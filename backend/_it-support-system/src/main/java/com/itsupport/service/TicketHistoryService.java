
package com.itsupport.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;

import com.itsupport.model.Ticket;
import com.itsupport.model.TicketHistory;
import com.itsupport.model.User;
import com.itsupport.repository.TicketHistoryRepository;
import com.itsupport.repository.TicketRepository;

@Service
public class TicketHistoryService {

    private final TicketHistoryRepository historyRepository;
    private final TicketRepository ticketRepository;

    public TicketHistoryService(
            TicketHistoryRepository historyRepository,
            TicketRepository ticketRepository) {

        this.historyRepository = historyRepository;
        this.ticketRepository = ticketRepository;
    }

    private void checkTicketAccess(String ticketId, User currentUser) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        String role = currentUser.getRole();

        if ("EMPLOYEE".equals(role) &&
                !currentUser.getId().equals(ticket.getEmployeeId())) {
            throw new AccessDeniedException("Access denied");
        }

        if ("AGENT".equals(role) &&
                !currentUser.getId().equals(ticket.getAssignedAgentId())) {
            throw new AccessDeniedException("Access denied");
        }

        if (!List.of("EMPLOYEE", "AGENT", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Access denied");
        }
    }

    public TicketHistory addHistory(
            String ticketId,
            User currentUser,
            String action,
            String description) {

        TicketHistory history = new TicketHistory();

        history.setTicketId(ticketId);
        history.setUserId(currentUser.getId());
        history.setUserRole(currentUser.getRole());
        history.setAction(action);
        history.setDescription(description);

        return historyRepository.save(history);
    }

    public List<TicketHistory> getHistory(
            String ticketId, User currentUser) {

        checkTicketAccess(ticketId, currentUser);

        return historyRepository
                .findByTicketIdOrderByCreatedAtAsc(ticketId);
    }
}
