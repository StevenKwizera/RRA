package rw.gov.rra.taxdashboard.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "audit_cases")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuditCase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "case_id", nullable = false, unique = true, length = 50)
    private String caseId;

    @Column(name = "taxpayer_id", nullable = false, length = 50)
    private String taxpayerId;

    @Column(name = "taxpayer_name", nullable = false, length = 200)
    private String taxpayerName;

    @Enumerated(EnumType.STRING)
    @Column(name = "audit_type", length = 50)
    private AuditType auditType;

    @Enumerated(EnumType.STRING)
    @Column(name = "risk_level", length = 20)
    private RiskLevel riskLevel;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20)
    private AuditStatus status;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "expected_end_date")
    private LocalDate expectedEndDate;

    @Column(name = "actual_end_date")
    private LocalDate actualEndDate;

    @Column(name = "auditor_name", length = 100)
    private String auditorName;

    @Column(name = "detected_discrepancy", length = 500)
    private String detectedDiscrepancy;

    @Column(name = "is_published")
    private Boolean published = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum AuditType {
        DESK_AUDIT,
        FIELD_AUDIT,
        COMPREHENSIVE,
        ISSUE_ORIENTED,
        REFUND_AUDIT
    }

    public enum RiskLevel {
        LOW,
        MEDIUM,
        HIGH,
        CRITICAL
    }

    public enum AuditStatus {
        SCHEDULED,
        IN_PROGRESS,
        PENDING_INFO,
        REVIEW,
        CLOSED,
        APPEAL
    }
}
