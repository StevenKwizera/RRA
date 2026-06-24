package rw.gov.rra.taxdashboard.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import rw.gov.rra.taxdashboard.entity.TaxCollection;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface TaxCollectionRepository extends JpaRepository<TaxCollection, Long> {

    @Query("SELECT SUM(t.amount) FROM TaxCollection t WHERE t.collectionDate BETWEEN :startDate AND :endDate")
    BigDecimal sumAmountBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t.taxType, SUM(t.amount) FROM TaxCollection t WHERE t.collectionDate BETWEEN :startDate AND :endDate GROUP BY t.taxType")
    List<Object[]> sumAmountByTaxTypeBetweenDates(@Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(t.province, 'Unknown'), SUM(t.amount) FROM TaxCollection t WHERE t.collectionDate BETWEEN :startDate AND :endDate GROUP BY COALESCE(t.province, 'Unknown') ORDER BY SUM(t.amount) DESC")
    List<Object[]> sumAmountByProvinceBetweenDates(@Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT SUM(t.amount) FROM TaxCollection t")
    BigDecimal sumTotalAmount();

    List<TaxCollection> findByCollectionDateBetween(LocalDate startDate, LocalDate endDate);

    Long countByCollectionDateBetween(LocalDate startDate, LocalDate endDate);

    @Query("SELECT t FROM TaxCollection t WHERE t.status = :status AND (t.published = false OR t.published IS NULL)")
    Page<TaxCollection> findCandidatesByStatus(@Param("status") TaxCollection.CollectionStatus status, Pageable pageable);

    @Query("SELECT t FROM TaxCollection t WHERE t.status = :status AND t.published = true")
    Page<TaxCollection> findPublishedByStatus(@Param("status") TaxCollection.CollectionStatus status, Pageable pageable);

    Page<TaxCollection> findByPublished(Boolean published, Pageable pageable);
}
