
package com.itsupport.service;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;

import com.itsupport.exception.ResourceNotFoundException;
import com.itsupport.model.Ticket;
import com.itsupport.model.TicketHistory;
import com.itsupport.model.User;
import com.itsupport.repository.TicketHistoryRepository;
import com.itsupport.repository.TicketRepository;
import com.itsupport.repository.UserRepository;

@Service
public class TicketHistoryService {

    private final TicketHistoryRepository historyRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public TicketHistoryService(
            TicketHistoryRepository historyRepository,
            TicketRepository ticketRepository,
            UserRepository userRepository) {

        this.historyRepository = historyRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }

    private void checkTicketAccess(String ticketId, User currentUser) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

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

        List<TicketHistory> list = historyRepository
                .findByTicketIdOrderByCreatedAtAsc(ticketId);
        if (list.isEmpty()) {
            return list;
        }
        Set<String> userIds = list.stream()
                .map(TicketHistory::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<String, String> nameById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getName));
        for (TicketHistory h : list) {
            h.setUserName(nameById.get(h.getUserId()));
        }
        return list;
    }
}
