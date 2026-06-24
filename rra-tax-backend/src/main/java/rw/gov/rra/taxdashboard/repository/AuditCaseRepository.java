package rw.gov.rra.taxdashboard.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import rw.gov.rra.taxdashboard.entity.AuditCase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;

@Repository
public interface AuditCaseRepository extends JpaRepository<AuditCase, Long> {
    @Query("SELECT a FROM AuditCase a WHERE a.published = true")
    Page<AuditCase> findPublished(Pageable pageable);

    @Query("SELECT a FROM AuditCase a WHERE a.published = false OR a.published IS NULL")
    Page<AuditCase> findCandidates(Pageable pageable);
}
