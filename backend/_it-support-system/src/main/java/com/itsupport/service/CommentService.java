
package com.itsupport.service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;

import com.itsupport.exception.ResourceNotFoundException;
import com.itsupport.model.Comment;
import com.itsupport.model.Ticket;
import com.itsupport.model.User;
import com.itsupport.repository.CommentRepository;
import com.itsupport.repository.TicketRepository;
import com.itsupport.repository.UserRepository;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public CommentService(
            CommentRepository commentRepository,
            TicketRepository ticketRepository,
            UserRepository userRepository) {

        this.commentRepository = commentRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }

    private Ticket checkTicketAccess(String ticketId, User currentUser) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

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

        Comment saved = commentRepository.save(comment);
        saved.setUserName(currentUser.getName());
        return saved;
    }

    public List<Comment> getComments(String ticketId, User currentUser) {

        checkTicketAccess(ticketId, currentUser);

        List<Comment> comments = commentRepository.findByTicketIdOrderByCreatedAtAsc(ticketId);
        if (comments.isEmpty()) {
            return comments;
        }
        Set<String> userIds = comments.stream()
                .map(Comment::getUserId)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());
        Map<String, String> nameById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getName));
        for (Comment c : comments) {
            c.setUserName(nameById.get(c.getUserId()));
        }
        return comments;
    }
}
