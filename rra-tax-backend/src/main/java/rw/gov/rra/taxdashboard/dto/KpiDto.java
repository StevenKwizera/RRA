package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.KpiDefinition;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KpiDto {
    private Long id;
    private String name;
    private String category;
    private String targetValue;
    private String currentValue;
    private String thresholdValue;
    private KpiDefinition.Trend trend;
    private String description;
    private Boolean active;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
