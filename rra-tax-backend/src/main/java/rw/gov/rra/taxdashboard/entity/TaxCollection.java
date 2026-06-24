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
@Table(name = "tax_collections")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaxCollection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "tax_type", nullable = false, length = 50)
    private TaxType taxType;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "collection_date", nullable = false)
    private LocalDate collectionDate;

    @Column(name = "taxpayer_id", length = 50)
    private String taxpayerId;

    @Column(name = "taxpayer_name", length = 200)
    private String taxpayerName;

    @Column(length = 50)
    private String province;

    @Column(length = 50)
    private String district;

    @Column(length = 100)
    private String sector;

    @Column(name = "payment_method", length = 50)
    private String paymentMethod;

    @Column(name = "transaction_reference", length = 100, unique = true)
    private String transactionReference;

    @Column(name = "fiscal_year")
    private Integer fiscalYear;

    @Column(name = "fiscal_quarter")
    private Integer fiscalQuarter;

    @Column(name = "fiscal_month")
    private Integer fiscalMonth;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CollectionStatus status;

    @Column(name = "is_published")
    private Boolean published = false;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public enum TaxType {
        VAT,
        INCOME_TAX,
        CORPORATE_TAX,
        CUSTOMS_DUTY,
        EXCISE_DUTY,
        PROPERTY_TAX,
        WITHHOLDING_TAX,
        OTHER
    }

    public enum CollectionStatus {
        PENDING,
        COMPLETED,
        VERIFIED,
        DISPUTED
    }
}
