
package com.itsupport.service;

import com.itsupport.model.User;
import com.itsupport.model.Ticket;
import com.itsupport.repository.UserRepository;
import com.itsupport.repository.TicketRepository;
import com.itsupport.repository.SLARepository;
import com.itsupport.model.SLA;
import com.itsupport.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;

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

        return savedTicket;
    }

    public List<Ticket> getAllTickets(String employeeId) {
        return ticketRepository.findByEmployeeId(employeeId);
    }

    public Ticket getTicketById(String id, String employeeId) {

        Ticket ticket = ticketRepository.findById(id)
               .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        if (!java.util.Objects.equals(ticket.getEmployeeId(), employeeId)) {
            throw new AccessDeniedException(
                    "You are not authorized to access this ticket");
        }

        return ticket;
    }

    public Ticket updateTicket(
            String id, Ticket updatedTicket, String employeeId) {

        Ticket existingTicket = getTicketById(id, employeeId);

        existingTicket.setTitle(updatedTicket.getTitle());
        existingTicket.setDescription(updatedTicket.getDescription());
        existingTicket.setPriority(updatedTicket.getPriority());
        existingTicket.setUpdatedAt(java.time.LocalDateTime.now());

        return ticketRepository.save(existingTicket);
    }

    public void deleteTicket(String id, String employeeId) {

        Ticket ticket = getTicketById(id, employeeId);

        ticketRepository.delete(ticket);
    }

    public List<Ticket> getAssignedTickets(String agentId) {
        return ticketRepository.findByAssignedAgentId(agentId);
    }

    public Ticket updateTicketStatus(
            String ticketId, User currentUser, String status) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        if (!java.util.Objects.equals(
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

        return updatedTicket;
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
                "Ticket assigned to agent " + agentId
        );

        return updatedTicket;
    }
}
