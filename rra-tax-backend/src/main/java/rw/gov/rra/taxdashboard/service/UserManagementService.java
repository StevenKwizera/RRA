package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rw.gov.rra.taxdashboard.dto.UserCreateDto;
import rw.gov.rra.taxdashboard.dto.UserListDto;
import rw.gov.rra.taxdashboard.dto.UserUpdateDto;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.repository.UserRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserManagementService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailService emailService;

    @Value("${app.default-reset-password:password123}")
    private String defaultResetPassword;

    public List<UserListDto> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::convertToListDto)
                .collect(Collectors.toList());
    }

    public UserListDto getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
        return convertToListDto(user);
    }

    @Transactional
    public UserListDto createUser(UserCreateDto createDto) {
        // Check if email already exists
        if (userRepository.existsByEmail(createDto.getEmail())) {
            throw new RuntimeException("User already exists with email: " + createDto.getEmail());
        }

        User user = new User();
        user.setEmail(createDto.getEmail());
        user.setName(createDto.getName());
        user.setRole(createDto.getRole());
        user.setDepartment(createDto.getDepartment());
        user.setPhone(createDto.getPhone());
        user.setActive(true);

        String encodedPassword = passwordEncoder.encode(createDto.getPassword());
        user.setPassword(encodedPassword);

        User savedUser = userRepository.save(user);
        System.out.println("UserManagementService: User created successfully with ID: " + savedUser.getId());

        try {
            emailService.sendPasswordResetEmail(
                    savedUser.getEmail(),
                    savedUser.getName(),
                    createDto.getPassword()
            );
        } catch (Exception e) {
            System.err.println("Failed to send new user credentials email: " + e.getMessage());
        }

        return convertToListDto(savedUser);
    }

    @Transactional
    public UserListDto updateUser(Long id, UserUpdateDto updateDto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));

        String previousEmail = user.getEmail();
        List<String> changedFields = new ArrayList<>();

        // Check email uniqueness if email is being changed
        if (updateDto.getEmail() != null && !updateDto.getEmail().equals(user.getEmail())) {
            if (userRepository.existsByEmail(updateDto.getEmail())) {
                throw new RuntimeException("Email already exists: " + updateDto.getEmail());
            }
            user.setEmail(updateDto.getEmail());
            changedFields.add("Email");
        }

        if (updateDto.getName() != null) {
            if (!updateDto.getName().equals(user.getName())) {
                changedFields.add("Name");
            }
            user.setName(updateDto.getName());
        }
        if (updateDto.getRole() != null) {
            if (user.getRole() != updateDto.getRole()) {
                changedFields.add("Role");
            }
            user.setRole(updateDto.getRole());
        }
        if (updateDto.getDepartment() != null) {
            if (!updateDto.getDepartment().equals(user.getDepartment())) {
                changedFields.add("Department");
            }
            user.setDepartment(updateDto.getDepartment());
        }
        if (updateDto.getPhone() != null) {
            if (!updateDto.getPhone().equals(user.getPhone())) {
                changedFields.add("Phone");
            }
            user.setPhone(updateDto.getPhone());
        }
        if (updateDto.getActive() != null) {
            if (!updateDto.getActive().equals(user.getActive())) {
                changedFields.add("Account Status");
            }
            user.setActive(updateDto.getActive());
        }

        User savedUser = userRepository.save(user);

        try {
            if (!changedFields.isEmpty()) {
                emailService.sendCredentialsUpdatedEmail(
                        savedUser.getEmail(),
                        savedUser.getName(),
                        changedFields,
                        updateDto.getAdminMessage()
                );

                if (!previousEmail.equals(savedUser.getEmail())) {
                    List<String> oldEmailChanges = new ArrayList<>(changedFields);
                    oldEmailChanges.add("Login Email changed to " + savedUser.getEmail());
                    emailService.sendCredentialsUpdatedEmail(
                            previousEmail,
                            savedUser.getName(),
                            oldEmailChanges,
                            updateDto.getAdminMessage()
                    );
                }
            }
        } catch (Exception e) {
            System.err.println("Failed to send user update notification email: " + e.getMessage());
        }

        return convertToListDto(savedUser);
    }

    @Transactional
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));

        // Prevent deletion of the last administrator
        if (user.getRole() == User.UserRole.ADMINISTRATOR) {
            long adminCount = userRepository.findByRole(User.UserRole.ADMINISTRATOR).size();
            if (adminCount <= 1) {
                throw new RuntimeException("Cannot delete the last administrator");
            }
        }

        try {
            emailService.sendAccountRemovedEmail(user.getEmail(), user.getName());
        } catch (Exception e) {
            System.err.println("Failed to send user deletion notification email: " + e.getMessage());
        }

        userRepository.delete(user);
    }

    @Transactional
    public UserListDto toggleUserStatus(Long id, String adminMessage) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));

        user.setActive(!user.getActive());
        User savedUser = userRepository.save(user);

        try {
            emailService.sendAccountStatusChangedEmail(
                    savedUser.getEmail(),
                    savedUser.getName(),
                    savedUser.getActive(),
                    adminMessage
            );
        } catch (Exception e) {
            System.err.println("Failed to send user status notification email: " + e.getMessage());
        }

        return convertToListDto(savedUser);
    }

    @Transactional
    public void resetUserPassword(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));

        user.setPassword(passwordEncoder.encode(defaultResetPassword));
        userRepository.save(user);

        emailService.sendPasswordResetEmail(user.getEmail(), user.getName(), defaultResetPassword);
    }

    private UserListDto convertToListDto(User user) {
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

}
