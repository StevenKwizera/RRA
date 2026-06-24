package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rw.gov.rra.taxdashboard.dto.MessageCreateDto;
import rw.gov.rra.taxdashboard.dto.MessageDto;
import rw.gov.rra.taxdashboard.dto.UserListDto;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.entity.UserMessage;
import rw.gov.rra.taxdashboard.repository.UserMessageRepository;
import rw.gov.rra.taxdashboard.repository.UserRepository;
import rw.gov.rra.taxdashboard.security.CustomUserDetails;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class MessagingService {

    @Autowired
    private UserMessageRepository userMessageRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public MessageDto sendMessage(MessageCreateDto createDto) {
        User sender = currentUser();
        User recipient = userRepository.findById(createDto.getRecipientId())
                .orElseThrow(() -> new RuntimeException("Recipient not found"));

        if (Boolean.FALSE.equals(recipient.getActive())) {
            throw new RuntimeException("Recipient account is inactive");
        }
        if (!canMessage(sender, recipient)) {
            throw new RuntimeException("You are not allowed to message this user role");
        }

        UserMessage message = new UserMessage();
        message.setSender(sender);
        message.setRecipient(recipient);
        message.setSubject(createDto.getSubject());
        message.setContent(createDto.getContent());
        message.setIsRead(false);

        return toDto(userMessageRepository.save(message));
    }

    public List<UserListDto> contacts() {
        User current = currentUser();
        return userRepository.findAll().stream()
                .filter(user -> !Objects.equals(user.getId(), current.getId()))
                .filter(user -> Boolean.TRUE.equals(user.getActive()))
                .filter(user -> canMessage(current, user))
                .sorted((left, right) -> {
                    int roleCompare = left.getRole().name().compareTo(right.getRole().name());
                    if (roleCompare != 0) {
                        return roleCompare;
                    }
                    return left.getName().compareToIgnoreCase(right.getName());
                })
                .map(this::toUserListDto)
                .collect(Collectors.toList());
    }

    public List<MessageDto> inbox() {
        User current = currentUser();
        return userMessageRepository.findByRecipientIdOrderByCreatedAtDesc(current.getId()).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<MessageDto> sent() {
        User current = currentUser();
        return userMessageRepository.findBySenderIdOrderByCreatedAtDesc(current.getId()).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<MessageDto> allMessages() {
        User current = currentUser();
        if (current.getRole() != User.UserRole.ADMINISTRATOR) {
            throw new RuntimeException("Only administrators can view all messages");
        }
        return userMessageRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<MessageDto> conversation(Long otherUserId) {
        User current = currentUser();
        User other = userRepository.findById(otherUserId)
                .orElseThrow(() -> new RuntimeException("Conversation partner not found"));

        if (Objects.equals(current.getId(), other.getId())) {
            throw new RuntimeException("Cannot open a conversation with yourself");
        }
        if (!canMessage(current, other) && !canMessage(other, current)) {
            throw new RuntimeException("You are not allowed to open this conversation");
        }

        return userMessageRepository.findConversationBetweenUsers(current.getId(), other.getId()).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public long unreadCount() {
        User current = currentUser();
        return userMessageRepository.countByRecipientIdAndIsReadFalse(current.getId());
    }

    @Transactional
    public void markRead(Long messageId) {
        User current = currentUser();
        UserMessage message = userMessageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Message not found"));

        if (!message.getRecipient().getId().equals(current.getId())) {
            throw new RuntimeException("Not allowed to update this message");
        }
        message.setIsRead(true);
        userMessageRepository.save(message);
    }

    private MessageDto toDto(UserMessage msg) {
        return MessageDto.builder()
                .id(msg.getId())
                .senderId(msg.getSender().getId())
                .senderName(msg.getSender().getName())
                .recipientId(msg.getRecipient().getId())
                .recipientName(msg.getRecipient().getName())
                .subject(msg.getSubject())
                .content(msg.getContent())
                .isRead(msg.getIsRead())
                .createdAt(msg.getCreatedAt())
                .build();
    }

    private UserListDto toUserListDto(User user) {
        return UserListDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .role(user.getRole())
                .department(user.getDepartment())
                .phone(user.getPhone())
                .active(user.getActive())
                .createdAt(user.getCreatedAt())
                .lastLogin(user.getLastLogin())
                .build();
    }

    private boolean canMessage(User sender, User recipient) {
        if (sender == null || recipient == null || sender.getRole() == null || recipient.getRole() == null) {
            return false;
        }

        if (Objects.equals(sender.getId(), recipient.getId())) {
            return false;
        }

        return switch (sender.getRole()) {
            case ADMINISTRATOR -> true;
            case MANAGER -> recipient.getRole() == User.UserRole.ADMINISTRATOR
                    || recipient.getRole() == User.UserRole.ANALYST;
            case ANALYST -> recipient.getRole() == User.UserRole.MANAGER;
            case VIEWER -> recipient.getRole() == User.UserRole.ANALYST;
        };
    }

    private User currentUser() {
        CustomUserDetails details = (CustomUserDetails) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return details.getUser();
    }
}
