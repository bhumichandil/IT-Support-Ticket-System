
package com.itsupport.service;

import java.util.Map;
import java.util.List;
import java.util.HashMap;

import org.springframework.stereotype.Service;

import com.itsupport.repository.TicketRepository;
import com.itsupport.repository.UserRepository;
import com.itsupport.model.User;

@Service
public class AdminDashboardService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public AdminDashboardService(
            TicketRepository ticketRepository,
            UserRepository userRepository) {

        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }

    public Map<String, Long> getDashboardStats() {

        return Map.of(
                "totalTickets", ticketRepository.count(),
                "openTickets", ticketRepository.countByStatus("OPEN"),
                "inProgressTickets", ticketRepository.countByStatus("IN_PROGRESS"),
                "resolvedTickets", ticketRepository.countByStatus("RESOLVED"),
                "unassignedTickets", ticketRepository.countByAssignedAgentIdIsNull(),
                "criticalTickets", ticketRepository.countByPriority("CRITICAL"),
                "highTickets", ticketRepository.countByPriority("HIGH"),
                "mediumTickets", ticketRepository.countByPriority("MEDIUM"),
                "lowTickets", ticketRepository.countByPriority("LOW")
        );
    }

    public List<Map<String, Object>> getAgentStats() {

        List<User> agents = userRepository.findByRole("AGENT");

        return agents.stream().map(agent -> {

            Map<String, Object> stats = new HashMap<>();

            stats.put("agentId", agent.getId());
            stats.put("agentName", agent.getName());
            stats.put("agentEmail", agent.getEmail());

            stats.put(
                    "assignedTickets",
                    ticketRepository.countByAssignedAgentId(agent.getId())
            );

            return stats;

        }).toList();
    }
}
