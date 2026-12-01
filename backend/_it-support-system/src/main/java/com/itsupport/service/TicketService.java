
package com.itsupport.service;

import java.util.List;

import org.springframework.stereotype.Service;
import com.itsupport.repository.TicketRepository;
import com.itsupport.model.Ticket;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;

    public TicketService(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    public Ticket createTicket(Ticket ticket) {
        ticket.setStatus("OPEN");
        return ticketRepository.save(ticket);
    }

    public List<Ticket> getAllTickets() {
        return ticketRepository.findAll();
    }

    public Ticket getTicketById(String id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Ticket not found with id: " + id));
    }

    public Ticket updateTicket(String id, Ticket updatedTicket) {

        Ticket existingTicket = getTicketById(id);

        existingTicket.setTitle(updatedTicket.getTitle());
        existingTicket.setDescription(updatedTicket.getDescription());
        existingTicket.setPriority(updatedTicket.getPriority());
        existingTicket.setStatus(updatedTicket.getStatus());
        existingTicket.setEmployeeId(updatedTicket.getEmployeeId());
existingTicket.setAssignedAgentId(updatedTicket.getAssignedAgentId());
        existingTicket.setUpdatedAt(java.time.LocalDateTime.now());

        return ticketRepository.save(existingTicket);
    }

    public void deleteTicket(String id) {
        Ticket ticket = getTicketById(id);
        ticketRepository.delete(ticket);
    }
}
