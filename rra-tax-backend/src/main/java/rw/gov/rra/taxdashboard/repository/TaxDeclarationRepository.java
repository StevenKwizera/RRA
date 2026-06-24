package rw.gov.rra.taxdashboard.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;

import java.time.LocalDate;

@Repository
public interface TaxDeclarationRepository extends JpaRepository<TaxDeclaration, Long> {

    Page<TaxDeclaration> findByIsLateTrue(Pageable pageable);

    Long countByIsLateTrue();

    Long countByIsLateTrueAndDeclarationDateBetween(LocalDate startDate, LocalDate endDate);

    Long countByDeclarationDateBetween(LocalDate startDate, LocalDate endDate);

    @Query("SELECT COUNT(d) FROM TaxDeclaration d WHERE d.isLate = false AND d.declarationDate BETWEEN :startDate AND :endDate")
    Long countTimelyDeclarations(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT d FROM TaxDeclaration d WHERE d.isLate = true AND (d.published = false OR d.published IS NULL)")
    Page<TaxDeclaration> findLateCandidates(Pageable pageable);

    @Query("SELECT d FROM TaxDeclaration d WHERE d.isLate = true AND d.published = true")
    Page<TaxDeclaration> findLatePublished(Pageable pageable);
}
