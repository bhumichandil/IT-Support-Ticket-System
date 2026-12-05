
package com.itsupport.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import com.itsupport.model.Feedback;
import com.itsupport.model.User;
import com.itsupport.service.FeedbackService;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @PostMapping("/{ticketId}")
    public Feedback addFeedback(
            @PathVariable String ticketId,
            @Valid @RequestBody Feedback feedback,
            Authentication authentication) {

        User employee = (User) authentication.getPrincipal();

        return feedbackService.addFeedback(ticketId, feedback, employee);
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @GetMapping("/my")
    public List<Feedback> getMyFeedback(Authentication authentication) {

        User employee = (User) authentication.getPrincipal();

        return feedbackService.getEmployeeFeedback(employee);
    }

    @PreAuthorize("hasRole('AGENT')")
    @GetMapping("/agent")
    public List<Feedback> getAgentFeedback(Authentication authentication) {

        User agent = (User) authentication.getPrincipal();

        return feedbackService.getAgentFeedback(agent);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/all")
    public List<Feedback> getAllFeedback() {

        return feedbackService.getAllFeedback();
    }
}
