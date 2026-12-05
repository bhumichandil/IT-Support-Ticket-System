
package com.itsupport.service;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import com.itsupport.exception.ResourceNotFoundException;
import com.itsupport.model.Feedback;
import com.itsupport.model.Ticket;
import com.itsupport.model.User;
import com.itsupport.repository.FeedbackRepository;
import com.itsupport.repository.TicketRepository;
import com.itsupport.repository.UserRepository;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            TicketRepository ticketRepository,
            UserRepository userRepository) {

        this.feedbackRepository = feedbackRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }

    private List<Feedback> enrichFeedbacks(List<Feedback> feedbacks) {
        if (feedbacks.isEmpty()) {
            return feedbacks;
        }
        Set<String> userIds = new HashSet<>();
        Set<String> ticketIds = new HashSet<>();
        for (Feedback f : feedbacks) {
            if (f.getEmployeeId() != null) userIds.add(f.getEmployeeId());
            if (f.getAgentId() != null) userIds.add(f.getAgentId());
            if (f.getTicketId() != null) ticketIds.add(f.getTicketId());
        }
        Map<String, String> nameById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getName));
        Map<String, String> titleById = ticketRepository.findAllById(ticketIds).stream()
                .collect(Collectors.toMap(Ticket::getId, Ticket::getTitle));

        for (Feedback f : feedbacks) {
            f.setEmployeeName(nameById.get(f.getEmployeeId()));
            f.setAgentName(nameById.get(f.getAgentId()));
            f.setTicketTitle(titleById.get(f.getTicketId()));
        }
        return feedbacks;
    }

    public Feedback addFeedback(
            String ticketId, Feedback feedback, User employee) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        if (!ticket.getEmployeeId().equals(employee.getId())) {
            throw new AccessDeniedException(
                    "You can only give feedback on your own tickets");
        }

        if (!"RESOLVED".equals(ticket.getStatus())) {
            throw new IllegalArgumentException(
                    "Feedback can only be given on resolved tickets");
        }

        if (ticket.getAssignedAgentId() == null) {
            throw new IllegalArgumentException(
                    "No agent is assigned to this ticket");
        }

        if (feedbackRepository.existsByTicketIdAndEmployeeId(
                ticketId, employee.getId())) {
            throw new IllegalArgumentException(
                    "Feedback already submitted for this ticket");
        }

        feedback.setTicketId(ticketId);
        feedback.setEmployeeId(employee.getId());
        feedback.setAgentId(ticket.getAssignedAgentId());

        Feedback saved = feedbackRepository.save(feedback);
        return enrichFeedbacks(List.of(saved)).get(0);
    }

    public List<Feedback> getEmployeeFeedback(User employee) {
        return enrichFeedbacks(feedbackRepository.findByEmployeeId(employee.getId()));
    }

    public List<Feedback> getAgentFeedback(User agent) {
        return enrichFeedbacks(feedbackRepository.findByAgentId(agent.getId()));
    }

    public List<Feedback> getAllFeedback() {
        return enrichFeedbacks(feedbackRepository.findAll());
    }
}
