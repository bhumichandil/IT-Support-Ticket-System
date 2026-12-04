
package com.itsupport.service;
import com.itsupport.model.User;
import java.util.List;
import com.itsupport.repository.UserRepository;
import org.springframework.stereotype.Service;
import com.itsupport.repository.TicketRepository;
import com.itsupport.model.Ticket;
import org.springframework.security.access.AccessDeniedException;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
   public TicketService(TicketRepository ticketRepository,
                     UserRepository userRepository) {
    this.ticketRepository = ticketRepository;
    this.userRepository = userRepository;
}

    public Ticket createTicket(Ticket ticket, String employeeId) {
        ticket.setEmployeeId(employeeId);
        ticket.setStatus("OPEN");
        return ticketRepository.save(ticket);
    }

    public List<Ticket> getAllTickets(String employeeId) {
        return ticketRepository.findByEmployeeId(employeeId);
    }

    public Ticket getTicketById(String id, String employeeId) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        if (!java.util.Objects.equals(ticket.getEmployeeId(), employeeId)) {
            throw new AccessDeniedException("You are not authorized to access this ticket");
        }

        return ticket;
    }

    public Ticket updateTicket(String id, Ticket updatedTicket, String employeeId) {

        Ticket existingTicket = getTicketById(id, employeeId);

        existingTicket.setTitle(updatedTicket.getTitle());
        existingTicket.setDescription(updatedTicket.getDescription());
        existingTicket.setPriority(updatedTicket.getPriority());
        // existingTicket.setStatus(updatedTicket.getStatus());

        // existingTicket.setAssignedAgentId(updatedTicket.getAssignedAgentId());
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

    public Ticket updateTicketStatus(String ticketId, String agentId, String status) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        if (!java.util.Objects.equals(ticket.getAssignedAgentId(), agentId)) {
            throw new AccessDeniedException("You are not authorized to update this ticket");
        }

        if (!List.of("IN_PROGRESS", "RESOLVED").contains(status)) {
            throw new IllegalArgumentException(
                    "Status must be IN_PROGRESS or RESOLVED");
        }
        ticket.setStatus(status);
        ticket.setUpdatedAt(java.time.LocalDateTime.now());

        return ticketRepository.save(ticket);
    }

   public Ticket assignTicket(String ticketId, String agentId) {

    Ticket ticket = ticketRepository.findById(ticketId)
            .orElseThrow(() -> new RuntimeException("Ticket not found"));

    User agent = userRepository.findById(agentId)
            .orElseThrow(() -> new RuntimeException("Agent not found"));

    if (!"AGENT".equals(agent.getRole())) {
        throw new IllegalArgumentException("Only users with AGENT role can be assigned tickets");
    }

    ticket.setAssignedAgentId(agentId);
    ticket.setUpdatedAt(java.time.LocalDateTime.now());

    return ticketRepository.save(ticket);
}
}
