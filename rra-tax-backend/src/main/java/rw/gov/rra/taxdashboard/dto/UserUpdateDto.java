package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.User;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserUpdateDto {

    @Email(message = "Invalid email format")
    private String email;

    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    private String name;

    private User.UserRole role;

    @Size(max = 100, message = "Department must not exceed 100 characters")
    private String department;

    @Size(max = 20, message = "Phone must not exceed 20 characters")
    private String phone;

    private Boolean active;

    @Size(max = 500, message = "Admin message must not exceed 500 characters")
    private String adminMessage;
}





