
package com.itsupport.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import com.itsupport.model.TicketHistory;
import com.itsupport.model.User;
import com.itsupport.service.TicketHistoryService;

@RestController
@RequestMapping("/api/tickets/{ticketId}/history")
public class TicketHistoryController {

    private final TicketHistoryService historyService;

    public TicketHistoryController(
            TicketHistoryService historyService) {
        this.historyService = historyService;
    }

    @GetMapping
    public List<TicketHistory> getHistory(
            @PathVariable String ticketId,
            @AuthenticationPrincipal User currentUser) {

        return historyService.getHistory(ticketId, currentUser);
    }
}
