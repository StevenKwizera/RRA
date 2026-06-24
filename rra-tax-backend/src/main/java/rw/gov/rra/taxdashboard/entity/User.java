package rw.gov.rra.taxdashboard.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    @Column(length = 20)
    private String phone;

    @Column(length = 100)
    private String department;

    @Column(nullable = false)
    private Boolean active = true;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    @Column(name = "login_otp_hash", length = 255)
    private String loginOtpHash;

    @Column(name = "login_otp_expires_at")
    private LocalDateTime loginOtpExpiresAt;

    @Column(name = "login_otp_attempts")
    private Integer loginOtpAttempts = 0;

    @Column(name = "login_otp_session_token", length = 120)
    private String loginOtpSessionToken;

    @Column(name = "login_otp_session_expires_at")
    private LocalDateTime loginOtpSessionExpiresAt;

    @Column(name = "login_otp_locked_until")
    private LocalDateTime loginOtpLockedUntil;

    public enum UserRole {
        ADMINISTRATOR,
        MANAGER,
        ANALYST,
        VIEWER
    }
}
