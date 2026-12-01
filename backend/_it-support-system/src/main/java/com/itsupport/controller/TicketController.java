package com.itsupport.controller;

import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;

import com.itsupport.model.Ticket;
import com.itsupport.service.TicketService;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping
public Ticket createTicket(@Valid @RequestBody Ticket ticket) {
    return ticketService.createTicket(ticket);
}

@GetMapping
public List<Ticket> getAllTickets() {
    return ticketService.getAllTickets();
}

@GetMapping("/{id}")
public Ticket getTicketById(@PathVariable String id) {
    return ticketService.getTicketById(id);
}

@PutMapping("/{id}")
public Ticket updateTicket(@PathVariable String id,@Valid @RequestBody Ticket ticket) {
    return ticketService.updateTicket(id, ticket);
}

@DeleteMapping("/{id}")
public String deleteTicket(@PathVariable String id) {
    ticketService.deleteTicket(id);
    return "Ticket deleted successfully";
}

}