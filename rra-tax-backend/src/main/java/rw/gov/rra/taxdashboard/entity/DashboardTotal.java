package rw.gov.rra.taxdashboard.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "dashboard_totals")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardTotal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PeriodType period;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "total_collected", precision = 18, scale = 2, nullable = false)
    private BigDecimal totalCollected = BigDecimal.ZERO;

    @Column(name = "total_declarations", nullable = false)
    private Long totalDeclarations = 0L;

    @Column(name = "late_declarations", nullable = false)
    private Long lateDeclarations = 0L;

    @Column(name = "compliance_rate", nullable = false)
    private Double complianceRate = 0.0;

    @Column(name = "in_audit", nullable = false)
    private Long inAudit = 0L;

    @Column(name = "in_immiscible", nullable = false)
    private Long inImmiscible = 0L;

    @Column(name = "payment_delay", nullable = false)
    private Long paymentDelay = 0L;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum PeriodType {
        TODAY, WEEK, MONTH, QUARTER, YEAR, OVERALL
    }
}
