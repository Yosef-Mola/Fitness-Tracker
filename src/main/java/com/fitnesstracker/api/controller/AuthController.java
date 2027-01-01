package com.fitnesstracker.api.controller;

import com.fitnesstracker.api.dto.AuthRequest;
import com.fitnesstracker.api.model.User;
import com.fitnesstracker.api.service.AuthService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public User register(@RequestBody AuthRequest request) {
        return authService.register(request.username(), request.password());
    }

    @PostMapping("/login")
    public User login(@RequestBody AuthRequest request) {
        return authService.login(request.username(), request.password());
    }

    @PostMapping("/rule")
    public User updateRule(@RequestParam Long userId, @RequestParam double threshold) {
        return authService.updateThreshold(userId, threshold);
    }
}