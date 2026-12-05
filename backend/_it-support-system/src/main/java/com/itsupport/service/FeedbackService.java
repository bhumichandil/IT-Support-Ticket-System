
package com.itsupport.service;

import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import com.itsupport.exception.ResourceNotFoundException;
import com.itsupport.model.Feedback;
import com.itsupport.model.Ticket;
import com.itsupport.model.User;
import com.itsupport.repository.FeedbackRepository;
import com.itsupport.repository.TicketRepository;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final TicketRepository ticketRepository;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            TicketRepository ticketRepository) {

        this.feedbackRepository = feedbackRepository;
        this.ticketRepository = ticketRepository;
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

        return feedbackRepository.save(feedback);
    }

    public List<Feedback> getAgentFeedback(User agent) {

        return feedbackRepository.findByAgentId(agent.getId());
    }

    public List<Feedback> getAllFeedback() {

        return feedbackRepository.findAll();
    }
}
