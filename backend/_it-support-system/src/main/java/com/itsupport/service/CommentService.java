
package com.itsupport.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;

import com.itsupport.model.Comment;
import com.itsupport.model.Ticket;
import com.itsupport.model.User;
import com.itsupport.repository.CommentRepository;
import com.itsupport.repository.TicketRepository;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final TicketRepository ticketRepository;

    public CommentService(
            CommentRepository commentRepository,
            TicketRepository ticketRepository) {

        this.commentRepository = commentRepository;
        this.ticketRepository = ticketRepository;
    }

    private Ticket checkTicketAccess(String ticketId, User currentUser) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        String role = currentUser.getRole();

        if ("EMPLOYEE".equals(role) &&
                !currentUser.getId().equals(ticket.getEmployeeId())) {
            throw new AccessDeniedException("You cannot access these comments");
        }

        if ("AGENT".equals(role) &&
                !currentUser.getId().equals(ticket.getAssignedAgentId())) {
            throw new AccessDeniedException("You cannot access these comments");
        }

        if (!List.of("EMPLOYEE", "AGENT", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Access denied");
        }

        return ticket;
    }

    public Comment addComment(
            Comment comment, String ticketId, User currentUser) {

        checkTicketAccess(ticketId, currentUser);

        comment.setTicketId(ticketId);
        comment.setUserId(currentUser.getId());
        comment.setUserRole(currentUser.getRole());

        return commentRepository.save(comment);
    }

    public List<Comment> getComments(String ticketId, User currentUser) {

        checkTicketAccess(ticketId, currentUser);

        return commentRepository.findByTicketIdOrderByCreatedAtAsc(ticketId);
    }
}
