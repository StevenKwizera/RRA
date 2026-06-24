package rw.gov.rra.taxdashboard.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "tax_declarations")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaxDeclaration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "declaration_number", nullable = false, unique = true, length = 100)
    private String declarationNumber;

    @Column(name = "taxpayer_id", nullable = false, length = 50)
    private String taxpayerId;

    @Column(name = "taxpayer_name", nullable = false, length = 200)
    private String taxpayerName;

    @Enumerated(EnumType.STRING)
    @Column(name = "tax_type", nullable = false, length = 50)
    private TaxCollection.TaxType taxType;

    @Column(name = "declared_amount", precision = 15, scale = 2)
    private BigDecimal declaredAmount;

    @Column(name = "declaration_date", nullable = false)
    private LocalDate declarationDate;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(name = "submission_date")
    private LocalDate submissionDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DeclarationStatus status;

    @Column(name = "is_late", nullable = false)
    private Boolean isLate = false;

    @Column(name = "is_published")
    private Boolean published = false;

    @Column(name = "late_days")
    private Integer lateDays = 0;

    @Column(name = "penalty_amount", precision = 15, scale = 2)
    private BigDecimal penaltyAmount;

    @Column(length = 50)
    private String province;

    @Column(length = 50)
    private String district;

    @Column(name = "fiscal_year")
    private Integer fiscalYear;

    @Column(name = "fiscal_quarter")
    private Integer fiscalQuarter;

    @Column(name = "fiscal_month")
    private Integer fiscalMonth;

    @Column(length = 500)
    private String remarks;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public enum DeclarationStatus {
        PENDING,
        SUBMITTED,
        UNDER_REVIEW,
        APPROVED,
        REJECTED,
        LATE
    }
}
