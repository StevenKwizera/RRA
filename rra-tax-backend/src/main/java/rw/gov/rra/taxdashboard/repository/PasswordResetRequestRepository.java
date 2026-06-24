package rw.gov.rra.taxdashboard.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import rw.gov.rra.taxdashboard.entity.PasswordResetRequest;

import java.util.List;
import java.util.Optional;

@Repository
public interface PasswordResetRequestRepository extends JpaRepository<PasswordResetRequest, Long> {

    List<PasswordResetRequest> findByStatusOrderByRequestedAtDesc(PasswordResetRequest.RequestStatus status);

    List<PasswordResetRequest> findByUserIdOrderByRequestedAtDesc(Long userId);

    @Query("SELECT pr FROM PasswordResetRequest pr WHERE pr.status = :status ORDER BY pr.requestedAt DESC")
    List<PasswordResetRequest> findPendingRequests(@Param("status") PasswordResetRequest.RequestStatus status);

    @Query("SELECT COUNT(pr) FROM PasswordResetRequest pr WHERE pr.status = 'PENDING'")
    long countPendingRequests();

    Optional<PasswordResetRequest> findTopByResetTokenHashAndTokenUsedAtIsNullOrderByRequestedAtDesc(String resetTokenHash);
}






