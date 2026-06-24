package rw.gov.rra.taxdashboard.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserStatusUpdateDto {

    @Size(max = 500, message = "Admin message must not exceed 500 characters")
    private String adminMessage;
}
