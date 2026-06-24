package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmailConfigStatusDto {
    private String provider;
    private boolean smtpConfigured;
    private boolean brevoConfigured;
    private String smtpHost;
    private String senderEmail;
    private boolean ready;
    private String hint;
}
