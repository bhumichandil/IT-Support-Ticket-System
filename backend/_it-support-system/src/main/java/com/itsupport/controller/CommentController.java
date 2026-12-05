
package com.itsupport.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import com.itsupport.model.Comment;
import com.itsupport.model.User;
import com.itsupport.service.CommentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/tickets/{ticketId}/comments")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @PostMapping
    public Comment addComment(
            @PathVariable String ticketId,
            @Valid @RequestBody Comment comment,
            @AuthenticationPrincipal User currentUser) {

        return commentService.addComment(
                comment,
                ticketId,
                currentUser
        );
    }

    @GetMapping
    public List<Comment> getComments(
            @PathVariable String ticketId,
            @AuthenticationPrincipal User currentUser) {

        return commentService.getComments(ticketId, currentUser);
    }
}
