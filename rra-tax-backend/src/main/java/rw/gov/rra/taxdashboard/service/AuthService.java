package rw.gov.rra.taxdashboard.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rw.gov.rra.taxdashboard.dto.AuthResponse;
import rw.gov.rra.taxdashboard.dto.LoginOtpResendRequest;
import rw.gov.rra.taxdashboard.dto.LoginOtpVerifyRequest;
import rw.gov.rra.taxdashboard.dto.LoginRequest;
import rw.gov.rra.taxdashboard.dto.UserDto;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.repository.UserRepository;
import rw.gov.rra.taxdashboard.security.CustomUserDetails;
import rw.gov.rra.taxdashboard.security.JwtUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;
    private static final int OTP_RESEND_COOLDOWN_SECONDS = 60;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private EmailService emailService;

    @Value("${app.mail.log-otp-on-failure:true}")
    private boolean logOtpOnFailure;

    @Value("${app.login.otp-expiry-minutes:10}")
    private int otpExpiryMinutes;

    @Value("${app.login.otp-session-minutes:15}")
    private int otpSessionMinutes;

    @Transactional
    public AuthResponse login(LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
            CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
            User user = userRepository.findByEmail(request.getEmail())
                    .orElseThrow(() -> new RuntimeException("User not found"));

            if (Boolean.FALSE.equals(user.getActive())) {
                SecurityContextHolder.clearContext();
                return AuthResponse.builder()
                        .success(false)
                        .message("Account is suspended. Contact an administrator.")
                        .build();
            }

            if (requiresOtp(user.getRole())) {
                SecurityContextHolder.clearContext();
                return issueLoginOtpChallenge(user);
            }

            return completeLogin(user, userDetails, authentication);
        } catch (Exception e) {
            SecurityContextHolder.clearContext();
            return AuthResponse.builder()
                    .success(false)
                    .message("Invalid email or password")
                    .build();
        }
    }

    @Transactional
    public AuthResponse verifyLoginOtp(LoginOtpVerifyRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElse(null);

        if (user == null || !requiresOtp(user.getRole())) {
            return AuthResponse.builder()
                    .success(false)
                    .message("Invalid OTP verification request")
                    .build();
        }

        if (isOtpLocked(user)) {
            return AuthResponse.builder()
                    .success(false)
                    .message("Too many failed attempts. Try again later.")
                    .build();
        }

        if (!isValidOtpSession(user, request.getOtpSessionToken())) {
            return AuthResponse.builder()
                    .success(false)
                    .message("OTP session expired. Sign in again.")
                    .build();
        }

        if (user.getLoginOtpExpiresAt() == null || user.getLoginOtpExpiresAt().isBefore(LocalDateTime.now())) {
            return AuthResponse.builder()
                    .success(false)
                    .message("OTP has expired. Request a new code.")
                    .build();
        }

        String submittedOtp = normalizeOtp(request.getOtp());
        if (submittedOtp == null || user.getLoginOtpHash() == null
                || !user.getLoginOtpHash().equals(hashOtp(submittedOtp))) {
            int attempts = (user.getLoginOtpAttempts() == null ? 0 : user.getLoginOtpAttempts()) + 1;
            user.setLoginOtpAttempts(attempts);
            if (attempts >= MAX_OTP_ATTEMPTS) {
                user.setLoginOtpLockedUntil(LocalDateTime.now().plusMinutes(LOCK_MINUTES));
            }
            userRepository.save(user);
            return AuthResponse.builder()
                    .success(false)
                    .message("Invalid or expired OTP code")
                    .build();
        }

        clearLoginOtpState(user);
        userRepository.save(user);

        CustomUserDetails userDetails = new CustomUserDetails(user);
        Authentication authenticated = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities());

        return completeLogin(user, userDetails, authenticated);
    }

    @Transactional
    public AuthResponse resendLoginOtp(LoginOtpResendRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!requiresOtp(user.getRole())) {
            throw new RuntimeException("OTP is not required for this account");
        }

        if (isOtpLocked(user)) {
            throw new RuntimeException("Too many failed attempts. Try again later.");
        }

        if (!isValidOtpSession(user, request.getOtpSessionToken())) {
            throw new RuntimeException("OTP session expired. Sign in again.");
        }

        if (user.getLoginOtpExpiresAt() != null) {
            LocalDateTime lastSent = user.getLoginOtpExpiresAt().minusMinutes(getOtpExpiryMinutes());
            LocalDateTime resendAllowedAt = lastSent.plusSeconds(OTP_RESEND_COOLDOWN_SECONDS);
            if (resendAllowedAt.isAfter(LocalDateTime.now())) {
                long waitSeconds = java.time.Duration.between(LocalDateTime.now(), resendAllowedAt).getSeconds();
                throw new RuntimeException("Please wait " + waitSeconds + " seconds before requesting a new OTP.");
            }
        }

        return issueLoginOtpChallenge(user);
    }

    public UserDto getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails) {
            User user = ((CustomUserDetails) authentication.getPrincipal()).getUser();
            return toUserDto(user);
        }
        return null;
    }

    public void changePassword(String currentPassword, String newPassword) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof CustomUserDetails)) {
            throw new RuntimeException("Unauthorized");
        }

        User user = ((CustomUserDetails) authentication.getPrincipal()).getUser();
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    private AuthResponse completeLogin(User user, CustomUserDetails userDetails, Authentication authentication) {
        SecurityContextHolder.getContext().setAuthentication(authentication);
        clearLoginOtpState(user);
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        String token = jwtUtils.generateToken(userDetails);

        return AuthResponse.builder()
                .token(token)
                .success(true)
                .otpRequired(false)
                .user(toUserDto(user))
                .message("Login successful")
                .build();
    }

    private AuthResponse issueLoginOtpChallenge(User user) {
        String otp = generateFiveDigitOtp();
        String sessionToken = generateSessionToken();
        int expiry = getOtpExpiryMinutes();

        user.setLoginOtpHash(hashOtp(otp));
        user.setLoginOtpExpiresAt(LocalDateTime.now().plusMinutes(expiry));
        user.setLoginOtpAttempts(0);
        user.setLoginOtpSessionToken(sessionToken);
        user.setLoginOtpSessionExpiresAt(LocalDateTime.now().plusMinutes(otpSessionMinutes));
        user.setLoginOtpLockedUntil(null);
        userRepository.save(user);

        boolean emailDeliveryFailed = false;
        try {
            emailService.sendLoginOtpEmail(user.getEmail(), user.getName(), otp, expiry);
        } catch (Exception e) {
            emailDeliveryFailed = true;
            log.error("OTP email failed for {}: {}", user.getEmail(), e.getMessage(), e);
            if (logOtpOnFailure) {
                log.warn("OTP for {} (email not delivered): {}", user.getEmail(), otp);
            }
        }

        String message = emailDeliveryFailed
                ? "Could not deliver OTP email. Check spam, verify your account email is correct, "
                + "or ask an admin to run email diagnostics. OTP expires in " + expiry + " minutes."
                : "A 5-digit OTP was sent to your email. It expires in " + expiry + " minutes.";

        return AuthResponse.builder()
                .success(true)
                .otpRequired(true)
                .otpSessionToken(sessionToken)
                .user(toUserDto(user))
                .emailDeliveryFailed(emailDeliveryFailed)
                .message(message)
                .build();
    }

    private boolean requiresOtp(User.UserRole role) {
        return role == User.UserRole.ADMINISTRATOR || role == User.UserRole.MANAGER;
    }

    private int getOtpExpiryMinutes() {
        if (otpExpiryMinutes < 5) {
            return 5;
        }
        if (otpExpiryMinutes > 10) {
            return 10;
        }
        return otpExpiryMinutes;
    }

    private boolean isValidOtpSession(User user, String sessionToken) {
        return sessionToken != null
                && sessionToken.equals(user.getLoginOtpSessionToken())
                && user.getLoginOtpSessionExpiresAt() != null
                && user.getLoginOtpSessionExpiresAt().isAfter(LocalDateTime.now());
    }

    private boolean isOtpLocked(User user) {
        return user.getLoginOtpLockedUntil() != null
                && user.getLoginOtpLockedUntil().isAfter(LocalDateTime.now());
    }

    private String normalizeOtp(String otp) {
        if (otp == null) {
            return null;
        }
        String digits = otp.replaceAll("\\D", "");
        return digits.length() == 5 ? digits : null;
    }

    private String generateFiveDigitOtp() {
        int value = 10000 + new SecureRandom().nextInt(90000);
        return String.valueOf(value);
    }

    private String generateSessionToken() {
        byte[] bytes = new byte[24];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashOtp(String otp) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(otp.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException("Failed to hash OTP");
        }
    }

    private void clearLoginOtpState(User user) {
        user.setLoginOtpHash(null);
        user.setLoginOtpExpiresAt(null);
        user.setLoginOtpAttempts(0);
        user.setLoginOtpSessionToken(null);
        user.setLoginOtpSessionExpiresAt(null);
        user.setLoginOtpLockedUntil(null);
    }

    private UserDto toUserDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .role(user.getRole())
                .department(user.getDepartment())
                .phone(user.getPhone())
                .build();
    }
}
