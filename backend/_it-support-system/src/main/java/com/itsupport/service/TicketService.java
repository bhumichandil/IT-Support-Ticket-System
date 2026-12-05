
package com.itsupport.service;

import com.itsupport.model.User;
import com.itsupport.model.Ticket;
import com.itsupport.repository.UserRepository;
import com.itsupport.repository.TicketRepository;
import com.itsupport.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final SLAService slaService;
    private final TicketHistoryService historyService;

    public TicketService(
            TicketRepository ticketRepository,
            UserRepository userRepository,
            SLAService slaService,
            TicketHistoryService historyService) {

        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.slaService = slaService;
        this.historyService = historyService;
    }

    private Ticket enrichTicket(Ticket ticket) {
        return enrichTickets(List.of(ticket)).get(0);
    }

    private List<Ticket> enrichTickets(List<Ticket> tickets) {
        if (tickets.isEmpty()) {
            return tickets;
        }
        Set<String> userIds = new HashSet<>();
        for (Ticket t : tickets) {
            if (t.getEmployeeId() != null) {
                userIds.add(t.getEmployeeId());
            }
            if (t.getAssignedAgentId() != null) {
                userIds.add(t.getAssignedAgentId());
            }
        }
        Map<String, String> nameById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getName));

        for (Ticket t : tickets) {
            if (t.getEmployeeId() != null) {
                t.setEmployeeName(nameById.get(t.getEmployeeId()));
            }
            if (t.getAssignedAgentId() != null) {
                t.setAssignedAgentName(nameById.get(t.getAssignedAgentId()));
            }
        }
        return tickets;
    }

    public Ticket createTicket(Ticket ticket, User currentUser) {

        ticket.setEmployeeId(currentUser.getId());
        ticket.setStatus("OPEN");

        Ticket savedTicket = ticketRepository.save(ticket);

        slaService.createSLA(savedTicket);

        historyService.addHistory(
                savedTicket.getId(),
                currentUser,
                "TICKET_CREATED",
                "Ticket created with priority " + savedTicket.getPriority()
        );

        return enrichTicket(savedTicket);
    }

    public List<Ticket> getAllTickets(String employeeId) {
        return enrichTickets(ticketRepository.findByEmployeeId(employeeId));
    }

    public List<Ticket> getAllSystemTickets() {
        return enrichTickets(ticketRepository.findAll());
    }

    public Ticket getTicketById(String id, User currentUser) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        String role = currentUser.getRole();

        if ("EMPLOYEE".equals(role) && !Objects.equals(ticket.getEmployeeId(), currentUser.getId())) {
            throw new AccessDeniedException("You are not authorized to access this ticket");
        }

        if ("AGENT".equals(role) && !Objects.equals(ticket.getAssignedAgentId(), currentUser.getId())) {
            throw new AccessDeniedException("You are not authorized to access this ticket");
        }

        if (!List.of("EMPLOYEE", "AGENT", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Access denied");
        }

        return enrichTicket(ticket);
    }

    public Ticket getTicketById(String id, String employeeId) {

        Ticket ticket = ticketRepository.findById(id)
               .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        if (!Objects.equals(ticket.getEmployeeId(), employeeId)) {
            throw new AccessDeniedException(
                    "You are not authorized to access this ticket");
        }

        return enrichTicket(ticket);
    }

    public Ticket updateTicket(
            String id, Ticket updatedTicket, User currentUser) {

        Ticket existingTicket = getTicketById(id, currentUser.getId());

        String oldPriority = existingTicket.getPriority();
        existingTicket.setTitle(updatedTicket.getTitle());
        existingTicket.setDescription(updatedTicket.getDescription());
        existingTicket.setPriority(updatedTicket.getPriority());
        existingTicket.setUpdatedAt(java.time.LocalDateTime.now());

        Ticket saved = ticketRepository.save(existingTicket);

        if (!Objects.equals(oldPriority, saved.getPriority())) {
            slaService.updateSLAForPriority(saved);
        }

        historyService.addHistory(
                saved.getId(),
                currentUser,
                "TICKET_UPDATED",
                "Ticket details updated (priority: " + saved.getPriority() + ")"
        );

        return enrichTicket(saved);
    }

    public void deleteTicket(String id, String employeeId) {

        Ticket ticket = getTicketById(id, employeeId);

        slaService.deleteByTicketId(id);
        ticketRepository.delete(ticket);
    }

    public List<Ticket> getAssignedTickets(String agentId) {
        return enrichTickets(ticketRepository.findByAssignedAgentId(agentId));
    }

    public Ticket updateTicketStatus(
            String ticketId, User currentUser, String status) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        if (!Objects.equals(
                ticket.getAssignedAgentId(), currentUser.getId())) {

            throw new AccessDeniedException(
                    "You are not authorized to update this ticket");
        }

        if (!List.of("IN_PROGRESS", "RESOLVED").contains(status)) {
            throw new IllegalArgumentException(
                    "Status must be IN_PROGRESS or RESOLVED");
        }

        String oldStatus = ticket.getStatus();

        if ("IN_PROGRESS".equals(status)) {
            slaService.markResponse(ticketId);
        }

        if ("RESOLVED".equals(status)) {
            slaService.markResolved(ticketId);
        }

        ticket.setStatus(status);
        ticket.setUpdatedAt(java.time.LocalDateTime.now());

        Ticket updatedTicket = ticketRepository.save(ticket);

        historyService.addHistory(
                ticketId,
                currentUser,
                "STATUS_UPDATED",
                "Ticket status changed from " + oldStatus + " to " + status
        );

        return enrichTicket(updatedTicket);
    }

    public Ticket assignTicket(
            String ticketId, String agentId, User currentUser) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        User agent = userRepository.findById(agentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent not found"));

        if (!"AGENT".equals(agent.getRole())) {
            throw new IllegalArgumentException(
                    "Only users with AGENT role can be assigned tickets");
        }

        ticket.setAssignedAgentId(agentId);
        ticket.setUpdatedAt(java.time.LocalDateTime.now());

        Ticket updatedTicket = ticketRepository.save(ticket);

        historyService.addHistory(
                ticketId,
                currentUser,
                "TICKET_ASSIGNED",
                "Ticket assigned to agent " + agent.getName()
        );

        return enrichTicket(updatedTicket);
    }
}
