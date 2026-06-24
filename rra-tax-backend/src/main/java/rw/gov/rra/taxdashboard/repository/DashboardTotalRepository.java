package rw.gov.rra.taxdashboard.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import rw.gov.rra.taxdashboard.entity.DashboardTotal;

import java.util.Optional;

@Repository
public interface DashboardTotalRepository extends JpaRepository<DashboardTotal, Long> {

    Optional<DashboardTotal> findTopByPeriodOrderByUpdatedAtDesc(DashboardTotal.PeriodType period);
}
