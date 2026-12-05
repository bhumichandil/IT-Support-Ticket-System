
package com.itsupport.controller;

import java.util.List;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import com.itsupport.model.SLA;
import com.itsupport.model.User;
import com.itsupport.service.SLAService;

@RestController
@RequestMapping("/api/sla")
public class SLAController {

    private final SLAService slaService;

    public SLAController(SLAService slaService) {
        this.slaService = slaService;
    }

    @GetMapping
    public List<SLA> getAccessibleSLAs(@AuthenticationPrincipal User currentUser) {
        return slaService.getAccessibleSLAs(currentUser);
    }

    @GetMapping("/{ticketId}")
    public SLA getSLAByTicketId(
            @PathVariable String ticketId,
            @AuthenticationPrincipal User currentUser) {

        return slaService.getSLAByTicketId(ticketId, currentUser);
    }
}
