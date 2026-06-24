package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.User;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserListDto {
    private Long id;
    private String email;
    private String name;
    private User.UserRole role;
    private String department;
    private String phone;
    private Boolean active;
    private LocalDateTime createdAt;
    private LocalDateTime lastLogin;
}





