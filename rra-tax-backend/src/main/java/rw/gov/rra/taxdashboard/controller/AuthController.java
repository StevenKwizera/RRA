package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.dto.AuthResponse;
import rw.gov.rra.taxdashboard.dto.ChangePasswordRequest;
import rw.gov.rra.taxdashboard.dto.LoginOtpResendRequest;
import rw.gov.rra.taxdashboard.dto.LoginOtpVerifyRequest;
import rw.gov.rra.taxdashboard.dto.LoginRequest;
import rw.gov.rra.taxdashboard.dto.UserDto;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.service.AuthService;
import rw.gov.rra.taxdashboard.repository.UserRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest loginRequest) {
        return ResponseEntity.ok(authService.login(loginRequest));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody LoginOtpVerifyRequest request) {
        AuthResponse response = authService.verifyLoginOtp(request);
        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        }
        return ResponseEntity.badRequest().body(response);
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<AuthResponse> resendOtp(@Valid @RequestBody LoginOtpResendRequest request) {
        try {
            return ResponseEntity.ok(authService.resendLoginOtp(request));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<AuthResponse> register(@RequestBody User user) {
        try {
            // Check if user already exists
            if (userRepository.existsByEmail(user.getEmail())) {
                return ResponseEntity.badRequest().body(AuthResponse.builder()
                        .success(false)
                        .message("Email already exists")
                        .build());
            }

            // Encode password
            user.setPassword(passwordEncoder.encode(user.getPassword()));
            
            // Save user
            userRepository.save(user);
            
            return ResponseEntity.ok(AuthResponse.builder()
                    .success(true)
                    .message("User registered successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder()
                    .success(false)
                    .message("Registration failed: " + e.getMessage())
                    .build());
        }
    }

    @PostMapping("/init-admin")
    public ResponseEntity<AuthResponse> initAdmin() {
        try {
            // Create Steven Kwizera admin user
            User adminUser = new User();
            adminUser.setEmail("kwizerasteven2000@gmail.com");
            adminUser.setPassword(passwordEncoder.encode("password123"));
            adminUser.setName("Steven Kwizera");
            adminUser.setRole(User.UserRole.ADMINISTRATOR);
            adminUser.setDepartment("IT Administration");
            adminUser.setPhone("0788123456");
            adminUser.setActive(true);
            
            userRepository.save(adminUser);
            
            return ResponseEntity.ok(AuthResponse.builder()
                    .success(true)
                    .message("Admin user created successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder()
                    .success(false)
                    .message("Failed to create admin: " + e.getMessage())
                    .build());
        }
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> getCurrentUser() {
        UserDto user = authService.getCurrentUser();
        if (user != null) {
            return ResponseEntity.ok(AuthResponse.builder()
                    .success(true)
                    .user(user)
                    .build());
        }
        return ResponseEntity.status(401).body(AuthResponse.builder()
                .success(false)
                .message("Unauthorized")
                .build());
    }

    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<AuthResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        try {
            authService.changePassword(request.getCurrentPassword(), request.getNewPassword());
            return ResponseEntity.ok(AuthResponse.builder()
                    .success(true)
                    .message("Password changed successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

}
