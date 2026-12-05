
package com.itsupport.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;

import com.itsupport.model.SLA;
import com.itsupport.model.Ticket;
import com.itsupport.model.User;
import com.itsupport.repository.SLARepository;
import com.itsupport.repository.TicketRepository;

@Service
public class SLAService {

    private final SLARepository slaRepository;
    private final TicketRepository ticketRepository;

    public SLAService(SLARepository slaRepository,
                      TicketRepository ticketRepository) {
        this.slaRepository = slaRepository;
        this.ticketRepository = ticketRepository;
    }

    public SLA createSLA(Ticket ticket) {

        SLA sla = new SLA();

        sla.setTicketId(ticket.getId());
        sla.setPriority(ticket.getPriority());

        LocalDateTime now = LocalDateTime.now();

        switch (ticket.getPriority()) {
            case "CRITICAL":
                sla.setResponseDeadline(now.plusMinutes(15));
                sla.setResolutionDeadline(now.plusHours(2));
                break;

            case "HIGH":
                sla.setResponseDeadline(now.plusMinutes(30));
                sla.setResolutionDeadline(now.plusHours(4));
                break;

            case "MEDIUM":
                sla.setResponseDeadline(now.plusHours(2));
                sla.setResolutionDeadline(now.plusHours(8));
                break;

            case "LOW":
                sla.setResponseDeadline(now.plusHours(4));
                sla.setResolutionDeadline(now.plusHours(24));
                break;

            default:
                throw new IllegalArgumentException("Invalid ticket priority");
        }

        return slaRepository.save(sla);
    }

    public void markResponse(String ticketId) {

        SLA sla = slaRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new RuntimeException("SLA not found"));

        if (sla.getRespondedAt() == null) {
            sla.setRespondedAt(LocalDateTime.now());
            slaRepository.save(sla);
        }
    }

    public void markResolved(String ticketId) {

        SLA sla = slaRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new RuntimeException("SLA not found"));

        if (sla.getResolvedAt() == null) {
            sla.setResolvedAt(LocalDateTime.now());
            slaRepository.save(sla);
        }
    }

    @Scheduled(fixedRate = 60000)
    public void checkSlaBreaches() {

        List<SLA> slaList = slaRepository.findAll();

        for (SLA sla : slaList) {

            LocalDateTime now = LocalDateTime.now();

            if (sla.getRespondedAt() == null &&
                    now.isAfter(sla.getResponseDeadline())) {
                sla.setResponseBreached(true);
            }

            if (sla.getResolvedAt() == null &&
                    now.isAfter(sla.getResolutionDeadline())) {
                sla.setResolutionBreached(true);
            }

            slaRepository.save(sla);
        }
    }

    public SLA getSLAByTicketId(String ticketId, User currentUser) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        String role = currentUser.getRole();

        if ("EMPLOYEE".equals(role) &&
                !currentUser.getId().equals(ticket.getEmployeeId())) {
            throw new AccessDeniedException("You cannot access this SLA");
        }

        if ("AGENT".equals(role) &&
                !currentUser.getId().equals(ticket.getAssignedAgentId())) {
            throw new AccessDeniedException("You cannot access this SLA");
        }

        if (!List.of("EMPLOYEE", "AGENT", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Access denied");
        }

        return slaRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new RuntimeException("SLA not found"));
    }
}
