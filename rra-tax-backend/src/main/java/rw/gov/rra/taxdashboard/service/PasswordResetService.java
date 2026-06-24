package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rw.gov.rra.taxdashboard.dto.PasswordResetConfirmDto;
import rw.gov.rra.taxdashboard.dto.PasswordResetHandleDto;
import rw.gov.rra.taxdashboard.dto.PasswordResetRequestCreateDto;
import rw.gov.rra.taxdashboard.dto.PasswordResetRequestDto;
import rw.gov.rra.taxdashboard.entity.PasswordResetRequest;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.repository.PasswordResetRequestRepository;
import rw.gov.rra.taxdashboard.repository.UserRepository;
import rw.gov.rra.taxdashboard.security.CustomUserDetails;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PasswordResetService {

    @Autowired
    private PasswordResetRequestRepository passwordResetRequestRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailService emailService;

    @Value("${app.reset-password-url:http://localhost:3000/reset-password}")
    private String resetPasswordUrl;

    @Value("${app.reset.token-expiry-minutes:30}")
    private int tokenExpiryMinutes;

    public PasswordResetRequestDto createPasswordResetRequest(PasswordResetRequestCreateDto requestDto) {
        // Find user by email
        User user = userRepository.findByEmail(requestDto.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found with email: " + requestDto.getEmail()));

        // Check if there's already a pending request for this user
        List<PasswordResetRequest> existingRequests = passwordResetRequestRepository
                .findByUserIdOrderByRequestedAtDesc(user.getId());

        PasswordResetRequest pendingRequest = existingRequests.stream()
                .filter(req -> req.getStatus() == PasswordResetRequest.RequestStatus.PENDING)
                .findFirst()
                .orElse(null);

        if (pendingRequest != null) {
            String resetToken = generateSecureToken();
            String resetLink = buildResetLink(resetToken);
            pendingRequest.setResetTokenHash(hashToken(resetToken));
            pendingRequest.setTokenExpiresAt(LocalDateTime.now().plusMinutes(tokenExpiryMinutes));
            pendingRequest.setTokenUsedAt(null);
            pendingRequest.setNewPassword(null);

            try {
                emailService.sendPasswordResetLinkEmail(user.getEmail(), user.getName(), resetLink);
                pendingRequest.setEmailSentAt(LocalDateTime.now());
            } catch (Exception e) {
                System.err.println("Failed to resend reset link email to user: " + e.getMessage());
                throw new RuntimeException("Password reset link could not be sent. Please try again later.");
            }

            PasswordResetRequest refreshedRequest = passwordResetRequestRepository.save(pendingRequest);
            return convertToDto(refreshedRequest);
        }

        // Create new password reset request
        PasswordResetRequest request = new PasswordResetRequest();
        request.setUser(user);
        request.setUserEmail(user.getEmail());
        request.setUserName(user.getName());
        request.setStatus(PasswordResetRequest.RequestStatus.PENDING);
        request.setRequestedAt(LocalDateTime.now());
        request.setTriggeredByAdmin(false);

        String resetToken = generateSecureToken();
        String resetLink = buildResetLink(resetToken);
        request.setResetTokenHash(hashToken(resetToken));
        request.setTokenExpiresAt(LocalDateTime.now().plusMinutes(tokenExpiryMinutes));
        request.setTokenUsedAt(null);

        PasswordResetRequest savedRequest = passwordResetRequestRepository.save(request);

        try {
            emailService.sendPasswordResetLinkEmail(user.getEmail(), user.getName(), resetLink);
            savedRequest.setEmailSentAt(LocalDateTime.now());
            savedRequest = passwordResetRequestRepository.save(savedRequest);
        } catch (Exception e) {
            System.err.println("Failed to send reset link email to user: " + e.getMessage());
            throw new RuntimeException("Password reset link could not be sent. Please try again later.");
        }

        // Notify all administrators about the new request
        try {
            List<User> admins = userRepository.findByRole(User.UserRole.ADMINISTRATOR);
            for (User admin : admins) {
                emailService.sendPasswordResetNotificationToAdmin(admin.getEmail(), user.getName(), user.getEmail());
            }
        } catch (Exception e) {
            // Log the error but don't fail the request creation
            System.err.println("Failed to send admin notification email: " + e.getMessage());
        }

        return convertToDto(savedRequest);
    }

    @Transactional
    public PasswordResetRequestDto handlePasswordResetRequest(PasswordResetHandleDto handleDto) {
        // Get current admin user
        CustomUserDetails currentUser = (CustomUserDetails) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        User admin = currentUser.getUser();

        // Find the request
        PasswordResetRequest request = passwordResetRequestRepository.findById(handleDto.getRequestId())
                .orElseThrow(() -> new RuntimeException("Password reset request not found"));

        if (request.getStatus() != PasswordResetRequest.RequestStatus.PENDING) {
            throw new RuntimeException("Request has already been processed");
        }

        // Update request status
        request.setStatus(handleDto.getAction());
        request.setHandledByAdmin(admin);
        request.setHandledAt(LocalDateTime.now());
        request.setAdminNotes(handleDto.getAdminNotes());

        if (handleDto.getAction() == PasswordResetRequest.RequestStatus.APPROVED) {
            String resetToken = generateSecureToken();
            String resetLink = buildResetLink(resetToken);
            User user = request.getUser();
            request.setResetTokenHash(hashToken(resetToken));
            request.setTokenExpiresAt(LocalDateTime.now().plusMinutes(tokenExpiryMinutes));
            request.setTokenUsedAt(null);
            request.setNewPassword(null);

            // Send email to user
            try {
                emailService.sendPasswordResetLinkEmail(user.getEmail(), user.getName(), resetLink);
                request.setEmailSentAt(LocalDateTime.now());
                request.setStatus(PasswordResetRequest.RequestStatus.APPROVED);
            } catch (Exception e) {
                request.setStatus(PasswordResetRequest.RequestStatus.APPROVED);
                request.setAdminNotes(safeAppendNote(request.getAdminNotes(), "Email sending failed: " + e.getMessage()));
            }
        }

        PasswordResetRequest savedRequest = passwordResetRequestRepository.save(request);
        return convertToDto(savedRequest);
    }

    public List<PasswordResetRequestDto> getAllPasswordResetRequests() {
        return passwordResetRequestRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<PasswordResetRequestDto> getPendingRequests() {
        return passwordResetRequestRepository.findPendingRequests(PasswordResetRequest.RequestStatus.PENDING)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public long getPendingRequestsCount() {
        return passwordResetRequestRepository.countPendingRequests();
    }

    @Transactional
    public PasswordResetRequestDto sendAdminResetLink(Long userId, String adminNotes) {
        CustomUserDetails currentUser = (CustomUserDetails) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        User admin = currentUser.getUser();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        String resetToken = generateSecureToken();
        String resetLink = buildResetLink(resetToken);

        PasswordResetRequest request = new PasswordResetRequest();
        request.setUser(user);
        request.setUserEmail(user.getEmail());
        request.setUserName(user.getName());
        request.setStatus(PasswordResetRequest.RequestStatus.APPROVED);
        request.setRequestedAt(LocalDateTime.now());
        request.setHandledByAdmin(admin);
        request.setHandledAt(LocalDateTime.now());
        request.setAdminNotes(adminNotes);
        request.setTriggeredByAdmin(true);
        request.setResetTokenHash(hashToken(resetToken));
        request.setTokenExpiresAt(LocalDateTime.now().plusMinutes(tokenExpiryMinutes));
        request.setTokenUsedAt(null);
        request.setNewPassword(null);

        try {
            emailService.sendPasswordResetLinkEmail(user.getEmail(), user.getName(), resetLink);
            request.setEmailSentAt(LocalDateTime.now());
        } catch (Exception e) {
            request.setAdminNotes(safeAppendNote(request.getAdminNotes(), "Email sending failed: " + e.getMessage()));
        }

        PasswordResetRequest saved = passwordResetRequestRepository.save(request);
        return convertToDto(saved);
    }

    @Transactional
    public void confirmPasswordReset(PasswordResetConfirmDto confirmDto) {
        String tokenHash = hashToken(confirmDto.getToken());
        PasswordResetRequest request = passwordResetRequestRepository
                .findTopByResetTokenHashAndTokenUsedAtIsNullOrderByRequestedAtDesc(tokenHash)
                .orElseThrow(() -> new RuntimeException("Invalid or expired reset token"));

        if (request.getTokenExpiresAt() == null || request.getTokenExpiresAt().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Reset token has expired");
        }
        if (request.getStatus() == PasswordResetRequest.RequestStatus.REJECTED) {
            throw new RuntimeException("Reset request was rejected");
        }

        User user = request.getUser();
        user.setPassword(passwordEncoder.encode(confirmDto.getNewPassword()));
        userRepository.save(user);

        request.setTokenUsedAt(LocalDateTime.now());
        request.setStatus(PasswordResetRequest.RequestStatus.COMPLETED);
        request.setNewPassword(null);
        passwordResetRequestRepository.save(request);
    }

    private PasswordResetRequestDto convertToDto(PasswordResetRequest request) {
        return PasswordResetRequestDto.builder()
                .id(request.getId())
                .userId(request.getUser().getId())
                .userEmail(request.getUserEmail())
                .userName(request.getUserName())
                .status(request.getStatus())
                .adminNotes(request.getAdminNotes())
                .handledByAdminId(request.getHandledByAdmin() != null ? request.getHandledByAdmin().getId() : null)
                .handledByAdminName(request.getHandledByAdmin() != null ? request.getHandledByAdmin().getName() : null)
                .handledAt(request.getHandledAt())
                .requestedAt(request.getRequestedAt())
                .emailSentAt(request.getEmailSentAt())
                .build();
    }

    private String generateSecureToken() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException("Failed to hash reset token");
        }
    }

    private String buildResetLink(String token) {
        String separator = resetPasswordUrl.contains("?") ? "&" : "?";
        return resetPasswordUrl + separator + "token=" + token;
    }

    private String safeAppendNote(String existing, String addition) {
        if (existing == null || existing.trim().isEmpty()) return addition;
        return existing + " (" + addition + ")";
    }
}
