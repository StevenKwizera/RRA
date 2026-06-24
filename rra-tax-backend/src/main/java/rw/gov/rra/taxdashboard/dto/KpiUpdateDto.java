package rw.gov.rra.taxdashboard.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.KpiDefinition;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class KpiUpdateDto {

    @Size(max = 150, message = "KPI name must not exceed 150 characters")
    private String name;

    @Size(max = 100, message = "Category must not exceed 100 characters")
    private String category;

    @Size(max = 100, message = "Target value must not exceed 100 characters")
    private String targetValue;

    @Size(max = 100, message = "Current value must not exceed 100 characters")
    private String currentValue;

    @Size(max = 100, message = "Threshold value must not exceed 100 characters")
    private String thresholdValue;

    private KpiDefinition.Trend trend;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;

    private Boolean active;
}
