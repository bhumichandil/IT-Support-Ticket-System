package com.itsupport.controller;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;
import java.util.List;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.security.core.Authentication;
import com.itsupport.model.User;

import com.itsupport.model.Ticket;
import com.itsupport.service.TicketService;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @PostMapping
    public Ticket createTicket(@Valid @RequestBody Ticket ticket,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.createTicket(ticket, user.getId());
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @GetMapping
    public List<Ticket> getAllTickets(Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.getAllTickets(user.getId());
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @GetMapping("/{id}")
    public Ticket getTicketById(@PathVariable String id,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.getTicketById(id, user.getId());
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @PutMapping("/{id}")
    public Ticket updateTicket(@PathVariable String id,
            @Valid @RequestBody Ticket ticket,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.updateTicket(id, ticket, user.getId());
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @DeleteMapping("/{id}")
    public String deleteTicket(@PathVariable String id,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        ticketService.deleteTicket(id, user.getId());

        return "Ticket deleted successfully";
    }

    @PreAuthorize("hasRole('AGENT')")
    @GetMapping("/assigned")
    public List<Ticket> getAssignedTickets(Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.getAssignedTickets(user.getId());
    }
    @PreAuthorize("hasRole('AGENT')")
@PutMapping("/{id}/status")
public Ticket updateTicketStatus(
        @PathVariable String id,
        @RequestBody java.util.Map<String, String> request,
        Authentication authentication) {

    User user = (User) authentication.getPrincipal();

    String status = request.get("status");

    return ticketService.updateTicketStatus(
            id, user.getId(), status
    );
}
@PreAuthorize("hasRole('ADMIN')")
@PutMapping("/{id}/assign/{agentId}")
public Ticket assignTicket(
        @PathVariable String id,
        @PathVariable String agentId) {

    return ticketService.assignTicket(id, agentId);
}
}