package rw.gov.rra.taxdashboard.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.entity.AuditCase;
import rw.gov.rra.taxdashboard.repository.AuditCaseRepository;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;
import rw.gov.rra.taxdashboard.repository.UserRepository;
import rw.gov.rra.taxdashboard.service.DashboardService;
import rw.gov.rra.taxdashboard.service.KpiService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Random;
import java.util.stream.IntStream;

@Component
@org.springframework.core.annotation.Order(1)
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @Autowired
    private TaxDeclarationRepository taxDeclarationRepository;

    @Autowired
    private AuditCaseRepository auditCaseRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private KpiService kpiService;

    @Override
    public void run(String... args) {
        ensureDataAndTotals();
    }

    public void ensureDataAndTotals() {
        if (userRepository.count() == 0) {
            seedUsers();
        }
        ensureDefaultUsers();

        if (taxCollectionRepository.count() == 0) {
            seedTaxCollections();
        }

        if (taxDeclarationRepository.count() == 0) {
            seedTaxDeclarations();
        }

        if (auditCaseRepository.count() == 0) {
            seedAuditCases();
        }

        ensureCurrentPeriodData();
        kpiService.ensureSampleKpis();
        dashboardService.recalculateAndStoreAllTotals();
    }

    private void seedUsers() {
        System.out.println("Seeding Users...");

        // Admin User
        User admin = new User();
        admin.setEmail("admin@rra.gov.rw");
        admin.setPassword(passwordEncoder.encode("password123"));
        admin.setName("System Administrator");
        admin.setRole(User.UserRole.ADMINISTRATOR);
        admin.setDepartment("IT Security");
        admin.setActive(true);
        userRepository.save(admin);

        // Manager
        User manager = new User();
        manager.setEmail("manager@rra.gov.rw");
        manager.setPassword(passwordEncoder.encode("password123"));
        manager.setName("Jane Doe");
        manager.setRole(User.UserRole.MANAGER);
        manager.setDepartment("Tax Compliance");
        manager.setActive(true);
        userRepository.save(manager);

        // Analyst
        User analyst = new User();
        analyst.setEmail("analyst@rra.gov.rw");
        analyst.setPassword(passwordEncoder.encode("password123"));
        analyst.setName("John Smith");
        analyst.setRole(User.UserRole.ANALYST);
        analyst.setDepartment("Data Analytics");
        analyst.setActive(true);
        userRepository.save(analyst);
    }

    private void ensureDefaultUsers() {
        ensureUser(
                "admin@rra.gov.rw",
                "System Administrator",
                User.UserRole.ADMINISTRATOR,
                "IT Security"
        );
        ensureUser(
                "manager@rra.gov.rw",
                "Jane Doe",
                User.UserRole.MANAGER,
                "Tax Compliance"
        );
        ensureUser(
                "analyst@rra.gov.rw",
                "John Smith",
                User.UserRole.ANALYST,
                "Data Analytics"
        );
    }

    private void ensureUser(String email, String name, User.UserRole role, String department) {
        if (userRepository.existsByEmail(email)) {
            return;
        }
        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("password123"));
        user.setName(name);
        user.setRole(role);
        user.setDepartment(department);
        user.setActive(true);
        userRepository.save(user);
    }

    private void seedTaxCollections() {
        System.out.println("Seeding Tax Collections (50 records)...");
        Random random = new Random();
        LocalDate startDate = LocalDate.now().minusMonths(12);

        for (int i = 0; i < 50; i++) {
            TaxCollection collection = new TaxCollection();
            collection.setAmount(BigDecimal.valueOf(10000 + (50000000 - 10000) * random.nextDouble()));
            collection.setCollectionDate(startDate.plusDays(random.nextInt(365)));
            collection.setTaxpayerId("TID" + (10000 + random.nextInt(90000)));
            collection.setTaxpayerName("Company " + i);

            TaxCollection.TaxType[] types = TaxCollection.TaxType.values();
            collection.setTaxType(types[random.nextInt(types.length)]);

            collection.setStatus(TaxCollection.CollectionStatus.COMPLETED);
            collection.setTransactionReference("TXN" + System.nanoTime() + i);
            collection.setFiscalYear(collection.getCollectionDate().getYear());
            collection.setFiscalMonth(collection.getCollectionDate().getMonthValue());
            collection.setFiscalQuarter(((collection.getCollectionDate().getMonthValue() - 1) / 3) + 1);

            taxCollectionRepository.save(collection);
        }
    }

    private void seedTaxDeclarations() {
        System.out.println("Seeding Tax Declarations (30 records)...");
        Random random = new Random();
        LocalDate startDate = LocalDate.now().minusMonths(12);

        for (int i = 0; i < 30; i++) {
            TaxDeclaration dec = new TaxDeclaration();
            dec.setDeclarationNumber("DEC-" + (20240000 + i));
            dec.setTaxpayerId("TID" + (10000 + random.nextInt(90000)));
            dec.setTaxpayerName("Business Entity " + i);
            dec.setDeclaredAmount(BigDecimal.valueOf(5000 + (5000000 - 5000) * random.nextDouble()));

            LocalDate decDate = startDate.plusDays(random.nextInt(365));
            dec.setDeclarationDate(decDate);
            dec.setDueDate(decDate.plusDays(15));

            boolean isLate = random.nextDouble() < 0.20; // 20% rate
            dec.setIsLate(isLate);

            if (isLate) {
                dec.setStatus(TaxDeclaration.DeclarationStatus.LATE);
                dec.setLateDays(random.nextInt(60) + 1);
            } else {
                dec.setStatus(TaxDeclaration.DeclarationStatus.SUBMITTED);
            }

            dec.setTaxType(TaxCollection.TaxType.values()[random.nextInt(8)]);

            // Set fiscal year based on declaration date
            dec.setFiscalYear(decDate.getYear());

            // Set a random province
            String[] provinces = {"Kigali", "Northern", "Southern", "Eastern", "Western"};
            dec.setProvince(provinces[random.nextInt(provinces.length)]);

            taxDeclarationRepository.save(dec);
        }
    }

    private void seedAuditCases() {
        System.out.println("Seeding Audit Cases (20 records)...");
        Random random = new Random();
        LocalDate startDate = LocalDate.now().minusMonths(12);

        for (int i = 0; i < 20; i++) {
            AuditCase audit = new AuditCase();
            audit.setCaseId("CASE-" + (2024000 + i));
            audit.setTaxpayerId("TID" + (10000 + random.nextInt(90000)));
            audit.setTaxpayerName("Audited Entity " + i);

            AuditCase.AuditType[] types = AuditCase.AuditType.values();
            audit.setAuditType(types[random.nextInt(types.length)]);

            AuditCase.RiskLevel[] risks = AuditCase.RiskLevel.values();
            audit.setRiskLevel(risks[random.nextInt(risks.length)]);

            AuditCase.AuditStatus[] statuses = AuditCase.AuditStatus.values();
            audit.setStatus(statuses[random.nextInt(statuses.length)]);

            LocalDate start = startDate.plusDays(random.nextInt(300));
            audit.setStartDate(start);
            audit.setExpectedEndDate(start.plusDays(30 + random.nextInt(60)));

            if (audit.getStatus() == AuditCase.AuditStatus.CLOSED) {
                audit.setActualEndDate(audit.getExpectedEndDate().plusDays(random.nextInt(20) - 10));
            }

            audit.setAuditorName("Auditor " + (1 + random.nextInt(10)));

            auditCaseRepository.save(audit);
        }
    }

    private void ensureCurrentPeriodData() {
        LocalDate now = LocalDate.now();
        LocalDate monthStart = now.withDayOfMonth(1);

        Long currentMonthCollections = taxCollectionRepository.countByCollectionDateBetween(monthStart, now);
        Long currentMonthDeclarations = taxDeclarationRepository.countByDeclarationDateBetween(monthStart, now);
        long currentMonthAudits = auditCaseRepository.findAll().stream()
                .filter(a -> a.getStartDate() != null)
                .filter(a -> !a.getStartDate().isBefore(monthStart) && !a.getStartDate().isAfter(now))
                .count();

        if (currentMonthCollections == null || currentMonthCollections == 0) {
            seedCurrentMonthCollections(now);
        }
        if (currentMonthDeclarations == null || currentMonthDeclarations == 0) {
            seedCurrentMonthDeclarations(now);
        }
        if (currentMonthAudits == 0) {
            seedCurrentMonthAudits(now);
        }
    }

    private void seedCurrentMonthCollections(LocalDate now) {
        Random random = new Random();
        String[] provinces = {"Kigali", "Northern", "Southern", "Eastern", "Western"};
        IntStream.range(0, 12).forEach(i -> {
            LocalDate date = now.minusDays(random.nextInt(Math.max(now.getDayOfMonth(), 1)));
            TaxCollection collection = new TaxCollection();
            collection.setAmount(BigDecimal.valueOf(500000 + random.nextInt(5000000)));
            collection.setCollectionDate(date);
            collection.setTaxpayerId("LIVE-TID-" + (10000 + i));
            collection.setTaxpayerName("Live Taxpayer " + (i + 1));
            collection.setTaxType(TaxCollection.TaxType.values()[i % TaxCollection.TaxType.values().length]);
            collection.setStatus(TaxCollection.CollectionStatus.COMPLETED);
            collection.setProvince(provinces[i % provinces.length]);
            collection.setTransactionReference("LIVE-TXN-" + System.nanoTime() + "-" + i);
            collection.setFiscalYear(date.getYear());
            collection.setFiscalMonth(date.getMonthValue());
            collection.setFiscalQuarter(((date.getMonthValue() - 1) / 3) + 1);
            taxCollectionRepository.save(collection);
        });
        System.out.println("Inserted current month tax collections for dashboard totals.");
    }

    private void seedCurrentMonthDeclarations(LocalDate now) {
        Random random = new Random();
        String[] provinces = {"Kigali", "Northern", "Southern", "Eastern", "Western"};
        IntStream.range(0, 10).forEach(i -> {
            LocalDate declarationDate = now.minusDays(random.nextInt(Math.max(now.getDayOfMonth(), 1)));
            TaxDeclaration declaration = new TaxDeclaration();
            declaration.setDeclarationNumber("LIVE-DEC-" + System.nanoTime() + "-" + i);
            declaration.setTaxpayerId("LIVE-DEC-TID-" + (20000 + i));
            declaration.setTaxpayerName("Live Declaration Taxpayer " + (i + 1));
            declaration.setTaxType(TaxCollection.TaxType.values()[i % TaxCollection.TaxType.values().length]);
            declaration.setDeclaredAmount(BigDecimal.valueOf(250000 + random.nextInt(2000000)));
            declaration.setDeclarationDate(declarationDate);
            declaration.setDueDate(declarationDate.plusDays(10));
            boolean isLate = i % 4 == 0;
            declaration.setIsLate(isLate);
            declaration.setLateDays(isLate ? (2 + random.nextInt(20)) : 0);
            declaration.setStatus(isLate ? TaxDeclaration.DeclarationStatus.LATE : TaxDeclaration.DeclarationStatus.SUBMITTED);
            declaration.setFiscalYear(declarationDate.getYear());
            declaration.setFiscalMonth(declarationDate.getMonthValue());
            declaration.setFiscalQuarter(((declarationDate.getMonthValue() - 1) / 3) + 1);
            declaration.setProvince(provinces[i % provinces.length]);
            taxDeclarationRepository.save(declaration);
        });
        System.out.println("Inserted current month tax declarations for dashboard totals.");
    }

    private void seedCurrentMonthAudits(LocalDate now) {
        IntStream.range(0, 6).forEach(i -> {
            AuditCase audit = new AuditCase();
            LocalDate startDate = now.minusDays(i * 2L);
            audit.setCaseId("LIVE-CASE-" + System.nanoTime() + "-" + i);
            audit.setTaxpayerId("LIVE-AUD-TID-" + (30000 + i));
            audit.setTaxpayerName("Live Audit Taxpayer " + (i + 1));
            audit.setAuditType(AuditCase.AuditType.values()[i % AuditCase.AuditType.values().length]);
            audit.setRiskLevel(AuditCase.RiskLevel.values()[i % AuditCase.RiskLevel.values().length]);
            audit.setStatus(i % 5 == 0 ? AuditCase.AuditStatus.APPEAL : AuditCase.AuditStatus.IN_PROGRESS);
            audit.setStartDate(startDate);
            audit.setExpectedEndDate(startDate.plusDays(30));
            audit.setAuditorName("Live Auditor " + (i + 1));
            auditCaseRepository.save(audit);
        });
        System.out.println("Inserted current month audit cases for dashboard totals.");
    }
}
