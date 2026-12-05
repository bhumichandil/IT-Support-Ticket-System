
package com.itsupport.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;

import com.itsupport.exception.ResourceNotFoundException;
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

    private void applyDeadlines(SLA sla, String priority, LocalDateTime baseTime) {
        switch (priority) {
            case "CRITICAL":
                sla.setResponseDeadline(baseTime.plusMinutes(15));
                sla.setResolutionDeadline(baseTime.plusHours(2));
                break;
            case "HIGH":
                sla.setResponseDeadline(baseTime.plusMinutes(30));
                sla.setResolutionDeadline(baseTime.plusHours(4));
                break;
            case "MEDIUM":
                sla.setResponseDeadline(baseTime.plusHours(2));
                sla.setResolutionDeadline(baseTime.plusHours(8));
                break;
            case "LOW":
                sla.setResponseDeadline(baseTime.plusHours(4));
                sla.setResolutionDeadline(baseTime.plusHours(24));
                break;
            default:
                throw new IllegalArgumentException("Invalid ticket priority");
        }
    }

    public SLA createSLA(Ticket ticket) {
        SLA sla = new SLA();
        sla.setTicketId(ticket.getId());
        sla.setPriority(ticket.getPriority());
        applyDeadlines(sla, ticket.getPriority(), LocalDateTime.now());
        return slaRepository.save(sla);
    }

    public void updateSLAForPriority(Ticket ticket) {
        slaRepository.findByTicketId(ticket.getId()).ifPresent(sla -> {
            if (sla.getRespondedAt() == null && sla.getResolvedAt() == null) {
                sla.setPriority(ticket.getPriority());
                LocalDateTime baseTime = sla.getCreatedAt() != null ? sla.getCreatedAt() : LocalDateTime.now();
                applyDeadlines(sla, ticket.getPriority(), baseTime);
                slaRepository.save(sla);
            }
        });
    }

    public void deleteByTicketId(String ticketId) {
        slaRepository.deleteByTicketId(ticketId);
    }

    public void markResponse(String ticketId) {
        SLA sla = slaRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SLA not found"));

        if (sla.getRespondedAt() == null) {
            LocalDateTime now = LocalDateTime.now();
            sla.setRespondedAt(now);
            if (sla.getResponseDeadline() != null && now.isAfter(sla.getResponseDeadline())) {
                sla.setResponseBreached(true);
            }
            slaRepository.save(sla);
        }
    }

    public void markResolved(String ticketId) {
        SLA sla = slaRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SLA not found"));

        LocalDateTime now = LocalDateTime.now();
        if (sla.getRespondedAt() == null) {
            sla.setRespondedAt(now);
            if (sla.getResponseDeadline() != null && now.isAfter(sla.getResponseDeadline())) {
                sla.setResponseBreached(true);
            }
        }
        if (sla.getResolvedAt() == null) {
            sla.setResolvedAt(now);
            if (sla.getResolutionDeadline() != null && now.isAfter(sla.getResolutionDeadline())) {
                sla.setResolutionBreached(true);
            }
            slaRepository.save(sla);
        }
    }

    private boolean refreshBreachStatus(SLA sla) {
        LocalDateTime now = LocalDateTime.now();
        boolean changed = false;

        if (sla.getRespondedAt() == null && sla.getResponseDeadline() != null &&
                now.isAfter(sla.getResponseDeadline()) && !sla.isResponseBreached()) {
            sla.setResponseBreached(true);
            changed = true;
        }

        if (sla.getResolvedAt() == null && sla.getResolutionDeadline() != null &&
                now.isAfter(sla.getResolutionDeadline()) && !sla.isResolutionBreached()) {
            sla.setResolutionBreached(true);
            changed = true;
        }

        return changed;
    }

    @Scheduled(fixedRate = 60000)
    public void checkSlaBreaches() {
        List<SLA> slaList = slaRepository.findAll();
        for (SLA sla : slaList) {
            if (refreshBreachStatus(sla)) {
                slaRepository.save(sla);
            }
        }
    }

    public SLA getSLAByTicketId(String ticketId, User currentUser) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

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

        SLA sla = slaRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SLA not found"));

        if (refreshBreachStatus(sla)) {
            sla = slaRepository.save(sla);
        }
        sla.setTicketTitle(ticket.getTitle());
        sla.setTicketStatus(ticket.getStatus());
        return sla;
    }

    public List<SLA> getAccessibleSLAs(User currentUser) {
        String role = currentUser.getRole();
        List<Ticket> tickets;

        if ("ADMIN".equals(role)) {
            tickets = ticketRepository.findAll();
        } else if ("AGENT".equals(role)) {
            tickets = ticketRepository.findByAssignedAgentId(currentUser.getId());
        } else if ("EMPLOYEE".equals(role)) {
            tickets = ticketRepository.findByEmployeeId(currentUser.getId());
        } else {
            throw new AccessDeniedException("Access denied");
        }

        if (tickets.isEmpty()) {
            return List.of();
        }

        Map<String, Ticket> ticketMap = tickets.stream()
                .collect(Collectors.toMap(Ticket::getId, t -> t));

        List<SLA> slas = slaRepository.findByTicketIdIn(List.copyOf(ticketMap.keySet()));
        for (SLA sla : slas) {
            if (refreshBreachStatus(sla)) {
                slaRepository.save(sla);
            }
            Ticket t = ticketMap.get(sla.getTicketId());
            if (t != null) {
                sla.setTicketTitle(t.getTitle());
                sla.setTicketStatus(t.getStatus());
            }
        }
        return slas;
    }
}
