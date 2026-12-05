
package com.itsupport.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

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
    public Ticket createTicket(
            @Valid @RequestBody Ticket ticket,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.createTicket(ticket, user);
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @GetMapping
    public List<Ticket> getAllTickets(Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.getAllTickets(user.getId());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/all")
    public List<Ticket> getAllSystemTickets() {
        return ticketService.getAllSystemTickets();
    }

    @PreAuthorize("hasAnyRole('EMPLOYEE', 'AGENT', 'ADMIN')")
    @GetMapping("/{id}")
    public Ticket getTicketById(
            @PathVariable String id,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.getTicketById(id, user);
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @PutMapping("/{id}")
    public Ticket updateTicket(
            @PathVariable String id,
            @Valid @RequestBody Ticket ticket,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.updateTicket(id, ticket, user);
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @DeleteMapping("/{id}")
    public String deleteTicket(
            @PathVariable String id,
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
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        String status = request.get("status");

        return ticketService.updateTicketStatus(id, user, status);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}/assign/{agentId}")
    public Ticket assignTicket(
            @PathVariable String id,
            @PathVariable String agentId,
            Authentication authentication) {

        User user = (User) authentication.getPrincipal();

        return ticketService.assignTicket(id, agentId, user);
    }
}
