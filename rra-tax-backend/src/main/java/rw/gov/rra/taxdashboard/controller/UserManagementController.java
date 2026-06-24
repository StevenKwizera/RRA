package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.dto.UserCreateDto;
import rw.gov.rra.taxdashboard.dto.UserListDto;
import rw.gov.rra.taxdashboard.dto.UserStatusUpdateDto;
import rw.gov.rra.taxdashboard.dto.UserUpdateDto;
import rw.gov.rra.taxdashboard.service.UserManagementService;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMINISTRATOR')")
public class UserManagementController {

    @Autowired
    private UserManagementService userManagementService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserListDto>>> getAllUsers() {
        List<UserListDto> users = userManagementService.getAllUsers();
        return ResponseEntity.ok(ApiResponse.<List<UserListDto>>builder()
                .success(true)
                .data(users)
                .build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserListDto>> getUserById(@PathVariable Long id) {
        try {
            UserListDto user = userManagementService.getUserById(id);
            return ResponseEntity.ok(ApiResponse.<UserListDto>builder()
                    .success(true)
                    .data(user)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<UserListDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserListDto>> createUser(@Valid @RequestBody UserCreateDto createDto) {
        try {
            System.out.println("UserManagementController: Creating user with email: " + createDto.getEmail());
            UserListDto user = userManagementService.createUser(createDto);
            System.out.println("UserManagementController: User created successfully: " + user.getEmail());
            return ResponseEntity.ok(ApiResponse.<UserListDto>builder()
                    .success(true)
                    .message("User created successfully")
                    .data(user)
                    .build());
        } catch (Exception e) {
            System.err.println("UserManagementController: Error creating user: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().body(ApiResponse.<UserListDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserListDto>> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateDto updateDto) {
        try {
            UserListDto user = userManagementService.updateUser(id, updateDto);
            return ResponseEntity.ok(ApiResponse.<UserListDto>builder()
                    .success(true)
                    .message("User updated successfully")
                    .data(user)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<UserListDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<UserListDto>> toggleUserStatus(
            @PathVariable Long id,
            @RequestBody(required = false) UserStatusUpdateDto statusUpdateDto) {
        try {
            String adminMessage = statusUpdateDto != null ? statusUpdateDto.getAdminMessage() : null;
            UserListDto user = userManagementService.toggleUserStatus(id, adminMessage);
            String statusMessage = user.getActive() ? "User activated" : "User deactivated";
            return ResponseEntity.ok(ApiResponse.<UserListDto>builder()
                    .success(true)
                    .message(statusMessage)
                    .data(user)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<UserListDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetUserPassword(@PathVariable Long id) {
        try {
            userManagementService.resetUserPassword(id);
            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("Password reset successfully. Login credentials were sent to the user's email.")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable Long id) {
        try {
            userManagementService.deleteUser(id);
            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("User deleted successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }
}


