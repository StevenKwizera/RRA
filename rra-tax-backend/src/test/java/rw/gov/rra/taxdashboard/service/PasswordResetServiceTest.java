package rw.gov.rra.taxdashboard.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import rw.gov.rra.taxdashboard.dto.PasswordResetConfirmDto;
import rw.gov.rra.taxdashboard.entity.PasswordResetRequest;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.repository.PasswordResetRequestRepository;
import rw.gov.rra.taxdashboard.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private PasswordResetRequestRepository passwordResetRequestRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private PasswordResetService passwordResetService;

    @Test
    void confirmPasswordResetUpdatesUserPasswordAndMarksRequestCompleted() {
        BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();
        String oldPlainPassword = "OldPass123!";
        String newPlainPassword = "NewPass123!";
        String oldHash = bcrypt.encode(oldPlainPassword);
        String newHash = bcrypt.encode(newPlainPassword);

        User user = new User();
        user.setId(99L);
        user.setEmail("user@rra.gov.rw");
        user.setPassword(oldHash);

        PasswordResetRequest request = new PasswordResetRequest();
        request.setId(7L);
        request.setUser(user);
        request.setStatus(PasswordResetRequest.RequestStatus.PENDING);
        request.setTokenExpiresAt(LocalDateTime.now().plusMinutes(10));
        request.setTokenUsedAt(null);

        when(passwordResetRequestRepository.findTopByResetTokenHashAndTokenUsedAtIsNullOrderByRequestedAtDesc(anyString()))
                .thenReturn(Optional.of(request));
        when(passwordEncoder.encode(newPlainPassword)).thenReturn(newHash);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(passwordResetRequestRepository.save(any(PasswordResetRequest.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        passwordResetService.confirmPasswordReset(new PasswordResetConfirmDto("raw-reset-token", newPlainPassword));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();

        assertNotNull(savedUser);
        assertEquals(user.getId(), savedUser.getId());
        assertTrue(bcrypt.matches(newPlainPassword, savedUser.getPassword()));
        assertTrue(!bcrypt.matches(oldPlainPassword, savedUser.getPassword()));

        ArgumentCaptor<PasswordResetRequest> requestCaptor = ArgumentCaptor.forClass(PasswordResetRequest.class);
        verify(passwordResetRequestRepository).save(requestCaptor.capture());
        PasswordResetRequest savedRequest = requestCaptor.getValue();

        assertEquals(PasswordResetRequest.RequestStatus.COMPLETED, savedRequest.getStatus());
        assertNotNull(savedRequest.getTokenUsedAt());
    }
}

