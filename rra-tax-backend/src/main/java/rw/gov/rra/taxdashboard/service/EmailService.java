package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import rw.gov.rra.taxdashboard.dto.EmailConfigStatusDto;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final RestTemplate restTemplate;

    @Value("${rra.mail.from:${spring.mail.username:}}")
    private String senderEmail;

    @Value("${rra.mail.brevo-key:}")
    private String brevoApiKey;

    @Value("${rra.mail.brevo-url:https://api.brevo.com/v3/smtp/email}")
    private String brevoUrl;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    @Value("${spring.mail.password:}")
    private String smtpPassword;

    @Value("${rra.mail.sender-name:RRA Tax Dashboard}")
    private String senderName;

    /** smtp | brevo | auto */
    @Value("${rra.mail.provider:auto}")
    private String mailProvider;

    @Value("${spring.mail.host:}")
    private String smtpHost;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.restTemplate = new RestTemplate();
    }

    public void sendPasswordResetEmail(String toEmail, String userName, String newPassword) {
        String emailBody = String.format(
            "Dear %s,\n\n" +
            "Your password has been reset by an administrator.\n\n" +
            "Your new login credentials:\n" +
            "Email: %s\n" +
            "Password: %s\n\n" +
            "Please log in with these credentials and change your password immediately for security.\n\n" +
            "If you did not request this password reset, please contact your administrator immediately.\n\n" +
            "Best regards,\n" +
            "RRA Tax Dashboard Administration\n" +
            "Rwanda Revenue Authority",
            userName, toEmail, newPassword
        );
        sendEmail(toEmail, "RRA Tax Dashboard - Password Reset", emailBody);
    }

    public void sendPasswordResetNotificationToAdmin(String adminEmail, String userName, String userEmail) {
        String emailBody = String.format(
            "Dear Administrator,\n\n" +
            "A new password reset request has been submitted.\n\n" +
            "User Details:\n" +
            "Name: %s\n" +
            "Email: %s\n\n" +
            "Please log in to the admin panel to review and process this request.\n\n" +
            "Best regards,\n" +
            "RRA Tax Dashboard System",
            userName, userEmail
        );
        sendEmail(adminEmail, "RRA Tax Dashboard - New Password Reset Request", emailBody);
    }

    public void sendPasswordResetLinkEmail(String toEmail, String userName, String resetLink) {
        String emailBody = String.format(
            "Dear %s,\n\n" +
            "An administrator initiated a password reset for your account.\n\n" +
            "Use this secure reset link:\n%s\n\n" +
            "This link will expire shortly. If you did not request this, contact the administrator immediately.\n\n" +
            "Best regards,\n" +
            "RRA Tax Dashboard Administration\n" +
            "Rwanda Revenue Authority",
            userName, resetLink
        );
        sendEmail(toEmail, "RRA Tax Dashboard - Password Reset Link", emailBody);
    }

    public void sendLoginOtpEmail(String toEmail, String userName, String otpCode, int expiryMinutes) {
        String emailBody = String.format(
            "Dear %s,\n\n" +
            "Use the 5-digit one-time password (OTP) below to complete your sign in:\n\n" +
            "OTP Code: %s\n\n" +
            "This code expires in %d minutes (valid for 5-10 minutes).\n" +
            "If you did not attempt to sign in, contact your administrator immediately.\n\n" +
            "Best regards,\n" +
            "RRA Tax Dashboard Security\n" +
            "Rwanda Revenue Authority",
            userName, otpCode, expiryMinutes
        );
        sendEmail(toEmail, "RRA Tax Dashboard - Your Login OTP Code", emailBody);
    }

    public void sendCredentialsUpdatedEmail(String toEmail, String userName, List<String> changedFields, String adminMessage) {
        String changedFieldsText = changedFields == null || changedFields.isEmpty()
                ? "Account details were updated."
                : "Updated fields: " + String.join(", ", changedFields) + ".";

        String adminMessageText = (adminMessage == null || adminMessage.trim().isEmpty())
                ? ""
                : "\nAdmin message: " + adminMessage.trim() + "\n";

        String emailBody = String.format(
            "Dear %s,\n\n" +
            "An administrator updated your account credentials/details.\n" +
            "%s%s\n" +
            "If you did not expect this change, please contact the administrator immediately.\n\n" +
            "Best regards,\n" +
            "RRA Tax Dashboard Administration\n" +
            "Rwanda Revenue Authority",
            userName, changedFieldsText, adminMessageText
        );
        sendEmail(toEmail, "RRA Tax Dashboard - Account Credentials Updated", emailBody);
    }

    public void sendAccountStatusChangedEmail(String toEmail, String userName, boolean isActive, String adminMessage) {
        String status = isActive ? "activated" : "suspended";
        String adminMessageText = (adminMessage == null || adminMessage.trim().isEmpty())
                ? ""
                : "\nAdmin message: " + adminMessage.trim() + "\n";

        String emailBody = String.format(
            "Dear %s,\n\n" +
            "An administrator has %s your account.\n" +
            "%s\n" +
            "If you believe this change is incorrect, please contact the administrator.\n\n" +
            "Best regards,\n" +
            "RRA Tax Dashboard Administration\n" +
            "Rwanda Revenue Authority",
            userName, status, adminMessageText
        );
        sendEmail(toEmail, "RRA Tax Dashboard - Account Status Updated", emailBody);
    }

    public void sendAccountRemovedEmail(String toEmail, String userName) {
        String emailBody = String.format(
            "Dear %s,\n\n" +
            "An administrator removed your account access from the RRA Tax Dashboard.\n\n" +
            "If you believe this was a mistake, please contact the administrator.\n\n" +
            "Best regards,\n" +
            "RRA Tax Dashboard Administration\n" +
            "Rwanda Revenue Authority",
            userName
        );
        sendEmail(toEmail, "RRA Tax Dashboard - Account Access Removed", emailBody);
    }

    public void sendTestEmail(String toEmail) {
        sendEmail(
                toEmail,
                "RRA Tax Dashboard - Email Test",
                "This is a test message from the RRA Tax Dashboard email service.\n\n"
                        + "If you received this, outbound email is configured correctly."
        );
    }

    public EmailConfigStatusDto getConfigurationStatus() {
        boolean smtp = isSmtpConfigured();
        boolean brevo = isBrevoConfigured();
        String provider = normalizeProvider();
        boolean ready = isProviderReady(provider, smtp, brevo);
        String from = resolveSenderEmail();
        String hint = buildConfigHint(provider, smtp, brevo, from, ready);

        return EmailConfigStatusDto.builder()
                .provider(provider)
                .smtpConfigured(smtp)
                .brevoConfigured(brevo)
                .smtpHost(smtpHost)
                .senderEmail(from)
                .ready(ready)
                .hint(hint)
                .build();
    }

    private void sendEmail(String to, String subject, String body) {
        String provider = normalizeProvider();
        boolean smtpReady = isSmtpConfigured();
        boolean brevoReady = isBrevoConfigured();

        if (!isProviderReady(provider, smtpReady, brevoReady)) {
            throw new IllegalStateException(
                    "Email is not configured for provider '" + provider + "'. "
                            + "Copy application-local.properties.example to application-local.properties "
                            + "and set Gmail SMTP (SPRING_MAIL_USERNAME + SPRING_MAIL_PASSWORD App Password), "
                            + "or set RRA_MAIL_BREVO_KEY for Brevo."
            );
        }

        if (shouldUseSmtp(provider, smtpReady)) {
            if (mailSender == null) {
                throw new IllegalStateException("JavaMailSender is not available. Check spring.mail.* settings.");
            }
            try {
                sendViaSmtp(to, subject, body);
                log.info("Email sent via SMTP ({}) to {} subject={}", smtpHost, to, subject);
                return;
            } catch (Exception e) {
                log.error("SMTP send failed via {}: {}", smtpHost, e.getMessage(), e);
                if ("smtp".equals(provider) || !brevoReady) {
                    throw new RuntimeException(
                            "SMTP email failed (" + smtpHost + "). For Gmail use an App Password, not your login password. "
                                    + e.getMessage(),
                            e
                    );
                }
                log.warn("Falling back to Brevo API after SMTP failure.");
            }
        }

        if (shouldUseBrevo(provider, brevoReady)) {
            String messageId = sendViaBrevoApi(to, subject, body);
            log.info("Email sent via Brevo API to {} subject={} messageId={}", to, subject, messageId);
            return;
        }

        throw new IllegalStateException("No email transport available for provider: " + provider);
    }

    private void sendViaSmtp(String to, String subject, String body) {
        String from = resolveSenderEmail();
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject(subject);
        message.setFrom(formatFromAddress(from));
        message.setText(body);
        mailSender.send(message);
    }

    private String resolveSenderEmail() {
        if (senderEmail != null && !senderEmail.trim().isEmpty()) {
            return senderEmail.trim();
        }
        if (smtpUsername != null && !smtpUsername.trim().isEmpty()) {
            return smtpUsername.trim();
        }
        return "";
    }

    private String formatFromAddress(String email) {
        if (senderName == null || senderName.trim().isEmpty()) {
            return email;
        }
        return senderName.trim() + " <" + email + ">";
    }

    private String normalizeProvider() {
        if (mailProvider == null) {
            return "auto";
        }
        return mailProvider.trim().toLowerCase();
    }

    private boolean shouldUseSmtp(String provider, boolean smtpReady) {
        if (!smtpReady) {
            return false;
        }
        return "smtp".equals(provider) || "auto".equals(provider);
    }

    private boolean shouldUseBrevo(String provider, boolean brevoReady) {
        if (!brevoReady) {
            return false;
        }
        return "brevo".equals(provider) || "auto".equals(provider);
    }

    private boolean isProviderReady(String provider, boolean smtpReady, boolean brevoReady) {
        if ("smtp".equals(provider)) {
            return smtpReady;
        }
        if ("brevo".equals(provider)) {
            return brevoReady;
        }
        return smtpReady || brevoReady;
    }

    private String buildConfigHint(String provider, boolean smtp, boolean brevo, String from, boolean ready) {
        if (!ready) {
            return "Copy application-local.properties.example to application-local.properties in the backend folder. "
                    + "Set Gmail: SPRING_MAIL_USERNAME, SPRING_MAIL_PASSWORD (Google App Password), MAIL_FROM, "
                    + "RRA_MAIL_PROVIDER=smtp. Restart the backend.";
        }
        if (from.isEmpty()) {
            return "Set MAIL_FROM to the same Gmail address as SPRING_MAIL_USERNAME.";
        }
        return "Active provider: " + provider + (smtp ? " (SMTP via " + smtpHost + ")" : "")
                + (brevo ? " (Brevo API available)" : "")
                + ". Test with POST /api/admin/email/test?to=your@email.com. "
                + "OTP is only sent for Administrator and Manager roles.";
    }

    private String sendViaBrevoApi(String to, String subject, String body) {
        if (brevoApiKey == null || brevoApiKey.trim().isEmpty()) {
            throw new IllegalStateException("Brevo API key is not configured (RRA_MAIL_BREVO_KEY)");
        }
        if (senderEmail == null || senderEmail.trim().isEmpty()) {
            throw new IllegalStateException("Sender email is not configured (MAIL_FROM)");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("api-key", brevoApiKey);

        Map<String, Object> sender = new HashMap<>();
        sender.put("email", senderEmail);
        sender.put("name", senderName);

        Map<String, Object> toEntry = new HashMap<>();
        toEntry.put("email", to);

        Map<String, Object> payload = new HashMap<>();
        payload.put("sender", sender);
        payload.put("to", List.of(toEntry));
        payload.put("subject", subject);
        payload.put("textContent", body);

        try {
            ResponseEntity<String> response = restTemplate.postForEntity(
                    brevoUrl,
                    new HttpEntity<>(payload, headers),
                    String.class
            );

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new IllegalStateException("Brevo API rejected email with status " + response.getStatusCode());
            }
            return response.getBody() != null ? response.getBody() : "accepted";
        } catch (HttpStatusCodeException e) {
            String detail = e.getResponseBodyAsString();
            log.error("Brevo API error status={} body={}", e.getStatusCode(), detail);
            throw new IllegalStateException(
                    "Brevo rejected the email (" + e.getStatusCode() + "). "
                            + "Verify MAIL_FROM is a verified sender in Brevo and RRA_MAIL_BREVO_KEY is valid. "
                            + detail,
                    e
            );
        }
    }

    private boolean isSmtpConfigured() {
        return smtpUsername != null && !smtpUsername.trim().isEmpty()
                && smtpPassword != null && !smtpPassword.trim().isEmpty();
    }

    private boolean isBrevoConfigured() {
        return brevoApiKey != null && !brevoApiKey.trim().isEmpty();
    }
}






