package com.itsupport.controller;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.itsupport.dto.RegisterRequest;
import com.itsupport.dto.UserResponse;
import com.itsupport.dto.LoginRequest;
import com.itsupport.dto.LoginResponse;
import com.itsupport.service.UserService;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public UserResponse registerUser(@Valid @RequestBody RegisterRequest request) {
        return userService.registerUser(request);
    }

    @PostMapping("/login")
    public LoginResponse loginUser(@Valid @RequestBody LoginRequest request) {
        return userService.loginUser(request);
    }

    @PreAuthorize("hasRole('ADMIN')")
@PostMapping("/agents")
public UserResponse createAgent(@Valid @RequestBody RegisterRequest request) {
    return userService.createAgent(request);
}
}