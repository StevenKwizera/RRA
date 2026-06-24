package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeclarationDto {

    private Long id;
    private String declarationNumber;
    private String taxpayerId;
    private String taxpayerName;
    private String taxType;
    private BigDecimal declaredAmount;
    private LocalDate declarationDate;
    private LocalDate dueDate;
    private LocalDate submissionDate;
    private String status;
    private Boolean isLate;
    private Integer lateDays;
    private BigDecimal penaltyAmount;
    private String province;
    private String district;
    private Integer fiscalYear;
    private Integer fiscalQuarter;
    private Integer fiscalMonth;
    private String remarks;
    private LocalDateTime createdAt;

    public static DeclarationDto fromEntity(TaxDeclaration entity) {
        return DeclarationDto.builder()
                .id(entity.getId())
                .declarationNumber(entity.getDeclarationNumber())
                .taxpayerId(entity.getTaxpayerId())
                .taxpayerName(entity.getTaxpayerName())
                .taxType(entity.getTaxType() != null ? entity.getTaxType().name() : null)
                .declaredAmount(entity.getDeclaredAmount())
                .declarationDate(entity.getDeclarationDate())
                .dueDate(entity.getDueDate())
                .submissionDate(entity.getSubmissionDate())
                .status(entity.getStatus() != null ? entity.getStatus().name() : null)
                .isLate(entity.getIsLate())
                .lateDays(entity.getLateDays())
                .penaltyAmount(entity.getPenaltyAmount())
                .province(entity.getProvince())
                .district(entity.getDistrict())
                .fiscalYear(entity.getFiscalYear())
                .fiscalQuarter(entity.getFiscalQuarter())
                .fiscalMonth(entity.getFiscalMonth())
                .remarks(entity.getRemarks())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
