package rw.gov.rra.taxdashboard.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeclarationCreateDto {

    @NotBlank(message = "Declaration number is required")
    @Size(max = 100, message = "Declaration number must not exceed 100 characters")
    private String declarationNumber;

    @NotBlank(message = "Taxpayer ID is required")
    @Size(max = 50, message = "Taxpayer ID must not exceed 50 characters")
    private String taxpayerId;

    @NotBlank(message = "Taxpayer name is required")
    @Size(max = 200, message = "Taxpayer name must not exceed 200 characters")
    private String taxpayerName;

    @NotNull(message = "Tax type is required")
    private TaxCollection.TaxType taxType;

    @NotNull(message = "Declared amount is required")
    @DecimalMin(value = "0.0", inclusive = false, message = "Declared amount must be greater than 0")
    private BigDecimal declaredAmount;

    @NotNull(message = "Declaration date is required")
    private LocalDate declarationDate;

    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    private LocalDate submissionDate;

    @NotNull(message = "Status is required")
    private TaxDeclaration.DeclarationStatus status;

    private String province;
    private String district;
    private Integer fiscalYear;
    private Integer fiscalQuarter;
    private Integer fiscalMonth;

    @Size(max = 500, message = "Remarks must not exceed 500 characters")
    private String remarks;
}
