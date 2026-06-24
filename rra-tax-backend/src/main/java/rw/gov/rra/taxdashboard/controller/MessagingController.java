package rw.gov.rra.taxdashboard.controller;

import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.dto.MessageCreateDto;
import rw.gov.rra.taxdashboard.dto.MessageDto;
import rw.gov.rra.taxdashboard.dto.UserListDto;
import rw.gov.rra.taxdashboard.service.MessagingService;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
@PreAuthorize("isAuthenticated()")
public class MessagingController {

    @Autowired
    private MessagingService messagingService;

    @PostMapping
    public ResponseEntity<ApiResponse<MessageDto>> send(@Valid @RequestBody MessageCreateDto createDto) {
        try {
            MessageDto result = messagingService.sendMessage(createDto);
            return ResponseEntity.ok(ApiResponse.<MessageDto>builder()
                    .success(true)
                    .message("Message sent")
                    .data(result)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<MessageDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @GetMapping("/inbox")
    public ResponseEntity<ApiResponse<List<MessageDto>>> inbox() {
        return ResponseEntity.ok(ApiResponse.<List<MessageDto>>builder()
                .success(true)
                .data(messagingService.inbox())
                .build());
    }

    @GetMapping("/sent")
    public ResponseEntity<ApiResponse<List<MessageDto>>> sent() {
        return ResponseEntity.ok(ApiResponse.<List<MessageDto>>builder()
                .success(true)
                .data(messagingService.sent())
                .build());
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<ApiResponse<List<MessageDto>>> allMessages() {
        return ResponseEntity.ok(ApiResponse.<List<MessageDto>>builder()
                .success(true)
                .data(messagingService.allMessages())
                .build());
    }

    @GetMapping("/contacts")
    public ResponseEntity<ApiResponse<List<UserListDto>>> contacts() {
        return ResponseEntity.ok(ApiResponse.<List<UserListDto>>builder()
                .success(true)
                .data(messagingService.contacts())
                .build());
    }

    @GetMapping("/thread/{userId}")
    public ResponseEntity<ApiResponse<List<MessageDto>>> thread(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.<List<MessageDto>>builder()
                .success(true)
                .data(messagingService.conversation(userId))
                .build());
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> unreadCount() {
        return ResponseEntity.ok(ApiResponse.<Long>builder()
                .success(true)
                .data(messagingService.unreadCount())
                .build());
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(@PathVariable Long id) {
        try {
            messagingService.markRead(id);
            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("Message marked as read")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }
}
