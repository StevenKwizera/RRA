package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.entity.AuditLog;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.repository.AuditLogRepository;
import rw.gov.rra.taxdashboard.repository.UserRepository;

import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
public class UsersController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @GetMapping
    public ResponseEntity<?> getAllUsers(@RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "10") int size) {
        try {
            Page<User> userPage = userRepository.findAll(
                    PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", userPage.getContent().stream()
                    .map(this::convertUserToMap)
                    .collect(Collectors.toList()));
            response.put("currentPage", userPage.getNumber());
            response.put("totalItems", userPage.getTotalElements());
            response.put("totalPages", userPage.getTotalPages());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving users: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<?> getAuditLogs(@RequestParam(defaultValue = "1") int page,
                                         @RequestParam(defaultValue = "50") int limit) {
        try {
            Page<AuditLog> auditPage = auditLogRepository.findAll(
                    PageRequest.of(page - 1, limit, Sort.by(Sort.Direction.DESC, "timestamp")));

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", auditPage.getContent().stream()
                    .map(this::convertAuditLogToMap)
                    .collect(Collectors.toList()));
            response.put("currentPage", auditPage.getNumber() + 1);
            response.put("totalItems", auditPage.getTotalElements());
            response.put("totalPages", auditPage.getTotalPages());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving audit logs: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    private Map<String, Object> convertUserToMap(User user) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", user.getId());
        map.put("name", user.getName());
        map.put("email", user.getEmail());
        map.put("role", user.getRole().name());
        map.put("department", user.getDepartment());
        map.put("phone", user.getPhone());
        map.put("active", user.getActive());
        map.put("lastLogin", user.getLastLogin());
        map.put("createdAt", user.getCreatedAt());
        return map;
    }

    private Map<String, Object> convertAuditLogToMap(AuditLog auditLog) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", auditLog.getId());
        map.put("user", auditLog.getUserEmail() != null ? auditLog.getUserEmail() : "Unknown");
        map.put("action", auditLog.getAction());
        map.put("resource", auditLog.getResourceType() + (auditLog.getResourceId() != null ? " #" + auditLog.getResourceId() : ""));
        map.put("details", auditLog.getDetails());
        map.put("ipAddress", auditLog.getIpAddress());
        map.put("userAgent", ""); // Not available in entity
        map.put("timestamp", auditLog.getCreatedAt());
        map.put("status", "Success"); // Default status
        return map;
    }
}
