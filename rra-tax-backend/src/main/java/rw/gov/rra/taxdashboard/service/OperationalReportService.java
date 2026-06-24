package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import rw.gov.rra.taxdashboard.dto.ReportColumnDto;
import rw.gov.rra.taxdashboard.entity.AuditCase;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;
import rw.gov.rra.taxdashboard.entity.User;
import rw.gov.rra.taxdashboard.repository.AuditCaseRepository;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class OperationalReportService {

    private static final DateTimeFormatter DISPLAY_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy", Locale.ENGLISH);

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @Autowired
    private TaxDeclarationRepository taxDeclarationRepository;

    @Autowired
    private AuditCaseRepository auditCaseRepository;

    @Autowired
    private TaxpayerAdminService taxpayerAdminService;

    public Map<String, Object> generate(String reportType, LocalDate startDate, LocalDate endDate, User preparedBy) {
        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException("Start date and end date are required");
        }
        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("End date must be on or after start date");
        }

        String type = reportType == null ? "" : reportType.trim().toUpperCase(Locale.ROOT);
        return switch (type) {
            case "TAXPAYER_LIST" -> buildTaxpayerList(startDate, endDate, preparedBy);
            case "DECLARATION_LIST" -> buildDeclarationList(startDate, endDate, preparedBy, false);
            case "LATE_DECLARATION_LIST" -> buildDeclarationList(startDate, endDate, preparedBy, true);
            case "TAX_COLLECTION_LIST" -> buildTaxCollectionList(startDate, endDate, preparedBy);
            case "COMPLIANCE_SUMMARY" -> buildComplianceSummary(startDate, endDate, preparedBy);
            case "TAX_SUMMARY" -> buildTaxSummary(startDate, endDate, preparedBy);
            case "AUDIT_CASE_LIST" -> buildAuditCaseList(startDate, endDate, preparedBy);
            case "PUBLISHED_TAXPAYERS" -> buildPublishedTaxpayers(startDate, endDate, preparedBy);
            case "REVENUE_BY_TAX_TYPE" -> buildRevenueByTaxType(startDate, endDate, preparedBy);
            case "PAYMENT_STATUS" -> buildPaymentStatus(startDate, endDate, preparedBy);
            default -> throw new IllegalArgumentException("Unknown report type: " + reportType);
        };
    }

    public List<Map<String, String>> listReportTypes() {
        List<Map<String, String>> types = new ArrayList<>();
        types.add(typeMeta("TAXPAYER_LIST", "Taxpayer Registry List", "All taxpayers with activity in the selected period"));
        types.add(typeMeta("DECLARATION_LIST", "Tax Declaration List", "Every declaration filed within the date range"));
        types.add(typeMeta("LATE_DECLARATION_LIST", "Late Declaration List", "Declarations marked late in the selected period"));
        types.add(typeMeta("TAX_COLLECTION_LIST", "Tax Collection List", "Tax payments recorded between the selected dates"));
        types.add(typeMeta("COMPLIANCE_SUMMARY", "Compliance Summary by Province", "Timely vs late declaration rates by province"));
        types.add(typeMeta("TAX_SUMMARY", "Tax Operations Summary", "High-level totals for collections, declarations, and compliance"));
        types.add(typeMeta("AUDIT_CASE_LIST", "Audit Case Register", "Audit cases started within the selected period"));
        types.add(typeMeta("PUBLISHED_TAXPAYERS", "Published Taxpayer Names", "Taxpayers published for paid, late, or audit visibility"));
        types.add(typeMeta("REVENUE_BY_TAX_TYPE", "Revenue by Tax Type", "Collection totals grouped by tax type"));
        types.add(typeMeta("PAYMENT_STATUS", "Payment Status Report", "Collections by payment status in the period"));
        return types;
    }

    private Map<String, String> typeMeta(String id, String title, String description) {
        Map<String, String> meta = new LinkedHashMap<>();
        meta.put("id", id);
        meta.put("title", title);
        meta.put("description", description);
        return meta;
    }

    private Map<String, Object> buildTaxpayerList(LocalDate start, LocalDate end, User preparedBy) {
        List<Map<String, Object>> registry = taxpayerAdminService.getTaxpayerRegistry(null);
        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;
        for (Map<String, Object> item : registry) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("taxpayerId", item.get("taxpayerId"));
            row.put("taxpayerName", item.get("taxpayerName"));
            row.put("totalCollections", item.get("totalCollections"));
            row.put("lateDeclarations", item.get("lateDeclarations"));
            row.put("provinces", joinList(item.get("provinces")));
            row.put("taxTypes", joinList(item.get("taxTypes")));
            rows.add(row);
        }

        return shell(
                "TAXPAYER_LIST",
                "Taxpayer Registry List",
                "Official Rwanda Revenue Authority taxpayer registry for the selected reporting period.",
                start,
                end,
                preparedBy,
                columns(
                        col("sn", "SN"),
                        col("taxpayerId", "Taxpayer ID"),
                        col("taxpayerName", "Taxpayer Name"),
                        col("totalCollections", "Collections"),
                        col("lateDeclarations", "Late Decl."),
                        col("provinces", "Provinces"),
                        col("taxTypes", "Tax Types")
                ),
                rows,
                List.of(
                        summary("Total Taxpayers", String.valueOf(rows.size()))
                )
        );
    }

    private Map<String, Object> buildDeclarationList(LocalDate start, LocalDate end, User preparedBy, boolean lateOnly) {
        List<TaxDeclaration> declarations = taxDeclarationRepository.findAll().stream()
                .filter(d -> !d.getDeclarationDate().isBefore(start) && !d.getDeclarationDate().isAfter(end))
                .filter(d -> !lateOnly || Boolean.TRUE.equals(d.getIsLate()))
                .sorted(Comparator.comparing(TaxDeclaration::getDeclarationDate).reversed())
                .toList();

        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;
        BigDecimal totalAmount = BigDecimal.ZERO;
        for (TaxDeclaration d : declarations) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("declarationNumber", d.getDeclarationNumber());
            row.put("taxpayerId", d.getTaxpayerId());
            row.put("taxpayerName", d.getTaxpayerName());
            row.put("taxType", formatEnum(d.getTaxType() != null ? d.getTaxType().name() : null));
            row.put("declaredAmount", formatMoney(d.getDeclaredAmount()));
            row.put("status", d.getStatus() != null ? d.getStatus().name() : "");
            row.put("declarationDate", formatDate(d.getDeclarationDate()));
            row.put("dueDate", formatDate(d.getDueDate()));
            row.put("lateDays", d.getLateDays() != null ? d.getLateDays() : 0);
            rows.add(row);
            if (d.getDeclaredAmount() != null) {
                totalAmount = totalAmount.add(d.getDeclaredAmount());
            }
        }

        String type = lateOnly ? "LATE_DECLARATION_LIST" : "DECLARATION_LIST";
        String title = lateOnly ? "Late Declaration List" : "Tax Declaration List";
        String subtitle = lateOnly
                ? "Late tax declarations recorded within the selected reporting period."
                : "All tax declarations recorded within the selected reporting period.";

        return shell(type, title, subtitle, start, end, preparedBy,
                columns(
                        col("sn", "SN"),
                        col("declarationNumber", "Declaration #"),
                        col("taxpayerName", "Taxpayer"),
                        col("taxType", "Tax Type"),
                        col("declaredAmount", "Amount"),
                        col("status", "Status"),
                        col("declarationDate", "Declared"),
                        col("dueDate", "Due"),
                        col("lateDays", "Late Days")
                ),
                rows,
                List.of(
                        summary("Total Records", String.valueOf(rows.size())),
                        summary("Total Declared", formatMoney(totalAmount))
                )
        );
    }

    private Map<String, Object> buildTaxCollectionList(LocalDate start, LocalDate end, User preparedBy) {
        List<TaxCollection> collections = taxCollectionRepository.findByCollectionDateBetween(start, end).stream()
                .sorted(Comparator.comparing(TaxCollection::getCollectionDate).reversed())
                .toList();

        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;
        BigDecimal total = BigDecimal.ZERO;
        for (TaxCollection c : collections) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("taxpayerId", c.getTaxpayerId());
            row.put("taxpayerName", c.getTaxpayerName());
            row.put("taxType", formatEnum(c.getTaxType() != null ? c.getTaxType().name() : null));
            row.put("amount", formatMoney(c.getAmount()));
            row.put("collectionDate", formatDate(c.getCollectionDate()));
            row.put("province", c.getProvince());
            row.put("status", c.getStatus() != null ? c.getStatus().name() : "");
            row.put("published", Boolean.TRUE.equals(c.getPublished()) ? "Yes" : "No");
            rows.add(row);
            if (c.getAmount() != null) {
                total = total.add(c.getAmount());
            }
        }

        return shell("TAX_COLLECTION_LIST", "Tax Collection List",
                "Tax collections recorded between the selected dates.",
                start, end, preparedBy,
                columns(
                        col("sn", "SN"),
                        col("taxpayerName", "Taxpayer"),
                        col("taxType", "Tax Type"),
                        col("amount", "Amount"),
                        col("collectionDate", "Date"),
                        col("province", "Province"),
                        col("status", "Status"),
                        col("published", "Published")
                ),
                rows,
                List.of(
                        summary("Total Collections", String.valueOf(rows.size())),
                        summary("Total Amount", formatMoney(total))
                )
        );
    }

    private Map<String, Object> buildComplianceSummary(LocalDate start, LocalDate end, User preparedBy) {
        String[] provinces = {"Kigali", "Northern", "Southern", "Eastern", "Western"};
        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;
        for (String province : provinces) {
            long total = taxDeclarationRepository.findAll().stream()
                    .filter(d -> province.equals(d.getProvince()))
                    .filter(d -> !d.getDeclarationDate().isBefore(start) && !d.getDeclarationDate().isAfter(end))
                    .count();
            long late = taxDeclarationRepository.findAll().stream()
                    .filter(d -> province.equals(d.getProvince()))
                    .filter(d -> !d.getDeclarationDate().isBefore(start) && !d.getDeclarationDate().isAfter(end))
                    .filter(d -> Boolean.TRUE.equals(d.getIsLate()))
                    .count();
            long timely = Math.max(0, total - late);
            double rate = total == 0 ? 0.0 : (timely * 100.0) / total;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("province", province);
            row.put("totalDeclarations", total);
            row.put("timelyDeclarations", timely);
            row.put("lateDeclarations", late);
            row.put("complianceRate", String.format(Locale.ENGLISH, "%.1f%%", rate));
            rows.add(row);
        }

        return shell("COMPLIANCE_SUMMARY", "Compliance Summary by Province",
                "Province-level compliance comparison for the selected period.",
                start, end, preparedBy,
                columns(
                        col("sn", "SN"),
                        col("province", "Province"),
                        col("totalDeclarations", "Total"),
                        col("timelyDeclarations", "Timely"),
                        col("lateDeclarations", "Late"),
                        col("complianceRate", "Compliance Rate")
                ),
                rows,
                List.of(summary("Provinces Covered", String.valueOf(rows.size())))
        );
    }

    private Map<String, Object> buildTaxSummary(LocalDate start, LocalDate end, User preparedBy) {
        BigDecimal collected = taxCollectionRepository.sumAmountBetweenDates(start, end);
        if (collected == null) {
            collected = BigDecimal.ZERO;
        }
        long declarations = taxDeclarationRepository.countByDeclarationDateBetween(start, end);
        long late = taxDeclarationRepository.countByIsLateTrueAndDeclarationDateBetween(start, end);
        long timely = taxDeclarationRepository.countTimelyDeclarations(start, end);
        double compliance = declarations == 0 ? 0.0 : (timely * 100.0) / declarations;

        List<Map<String, Object>> rows = new ArrayList<>();
        rows.add(metricRow(1, "Total Tax Collected", formatMoney(collected)));
        rows.add(metricRow(2, "Total Declarations", String.valueOf(declarations)));
        rows.add(metricRow(3, "Timely Declarations", String.valueOf(timely)));
        rows.add(metricRow(4, "Late Declarations", String.valueOf(late)));
        rows.add(metricRow(5, "Compliance Rate", String.format(Locale.ENGLISH, "%.1f%%", compliance)));

        return shell("TAX_SUMMARY", "Tax Operations Summary",
                "Executive summary of tax operations for the selected period.",
                start, end, preparedBy,
                columns(col("sn", "SN"), col("metric", "Metric"), col("value", "Value")),
                rows,
                List.of(
                        summary("Period", formatDate(start) + " to " + formatDate(end)),
                        summary("Compliance", String.format(Locale.ENGLISH, "%.1f%%", compliance))
                )
        );
    }

    private Map<String, Object> buildAuditCaseList(LocalDate start, LocalDate end, User preparedBy) {
        List<AuditCase> cases = auditCaseRepository.findAll().stream()
                .filter(a -> a.getStartDate() != null
                        && !a.getStartDate().isBefore(start)
                        && !a.getStartDate().isAfter(end))
                .sorted(Comparator.comparing(AuditCase::getStartDate, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();

        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;
        for (AuditCase a : cases) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("caseId", a.getCaseId());
            row.put("taxpayerName", a.getTaxpayerName());
            row.put("auditType", formatEnum(a.getAuditType() != null ? a.getAuditType().name() : null));
            row.put("riskLevel", a.getRiskLevel() != null ? a.getRiskLevel().name() : "");
            row.put("status", a.getStatus() != null ? a.getStatus().name() : "");
            row.put("startDate", formatDate(a.getStartDate()));
            row.put("auditorName", a.getAuditorName());
            row.put("published", Boolean.TRUE.equals(a.getPublished()) ? "Yes" : "No");
            rows.add(row);
        }

        return shell("AUDIT_CASE_LIST", "Audit Case Register",
                "Audit cases opened within the selected reporting period.",
                start, end, preparedBy,
                columns(
                        col("sn", "SN"),
                        col("caseId", "Case ID"),
                        col("taxpayerName", "Taxpayer"),
                        col("auditType", "Audit Type"),
                        col("riskLevel", "Risk"),
                        col("status", "Status"),
                        col("startDate", "Start Date"),
                        col("published", "Published")
                ),
                rows,
                List.of(summary("Total Cases", String.valueOf(rows.size())))
        );
    }

    private Map<String, Object> buildPublishedTaxpayers(LocalDate start, LocalDate end, User preparedBy) {
        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;

        for (TaxCollection c : taxCollectionRepository.findAll()) {
            if (!Boolean.TRUE.equals(c.getPublished())) continue;
            if (c.getCollectionDate() == null || c.getCollectionDate().isBefore(start) || c.getCollectionDate().isAfter(end)) {
                continue;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("category", "Paid Taxpayer");
            row.put("taxpayerName", c.getTaxpayerName());
            row.put("taxpayerId", c.getTaxpayerId());
            row.put("detail", formatMoney(c.getAmount()));
            row.put("referenceDate", formatDate(c.getCollectionDate()));
            rows.add(row);
        }

        for (TaxDeclaration d : taxDeclarationRepository.findAll()) {
            if (!Boolean.TRUE.equals(d.getPublished())) continue;
            if (d.getDeclarationDate() == null || d.getDeclarationDate().isBefore(start) || d.getDeclarationDate().isAfter(end)) {
                continue;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("category", "Late Declaration");
            row.put("taxpayerName", d.getTaxpayerName());
            row.put("taxpayerId", d.getTaxpayerId());
            row.put("detail", (d.getLateDays() != null ? d.getLateDays() : 0) + " days late");
            row.put("referenceDate", formatDate(d.getDeclarationDate()));
            rows.add(row);
        }

        for (AuditCase a : auditCaseRepository.findAll()) {
            if (!Boolean.TRUE.equals(a.getPublished())) continue;
            if (a.getStartDate() == null || a.getStartDate().isBefore(start) || a.getStartDate().isAfter(end)) {
                continue;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("category", "Audit Case");
            row.put("taxpayerName", a.getTaxpayerName());
            row.put("taxpayerId", a.getTaxpayerId());
            row.put("detail", a.getStatus() != null ? a.getStatus().name() : "");
            row.put("referenceDate", formatDate(a.getStartDate()));
            rows.add(row);
        }

        return shell("PUBLISHED_TAXPAYERS", "Published Taxpayer Names",
                "Taxpayers published for operational visibility in the selected period.",
                start, end, preparedBy,
                columns(
                        col("sn", "SN"),
                        col("category", "Category"),
                        col("taxpayerName", "Taxpayer Name"),
                        col("taxpayerId", "Taxpayer ID"),
                        col("detail", "Detail"),
                        col("referenceDate", "Reference Date")
                ),
                rows,
                List.of(summary("Published Records", String.valueOf(rows.size())))
        );
    }

    private Map<String, Object> buildRevenueByTaxType(LocalDate start, LocalDate end, User preparedBy) {
        List<Object[]> grouped = taxCollectionRepository.sumAmountByTaxTypeBetweenDates(start, end);
        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;
        BigDecimal grandTotal = BigDecimal.ZERO;
        for (Object[] item : grouped) {
            TaxCollection.TaxType taxType = (TaxCollection.TaxType) item[0];
            BigDecimal amount = (BigDecimal) item[1];
            if (amount == null) {
                amount = BigDecimal.ZERO;
            }
            grandTotal = grandTotal.add(amount);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("taxType", formatEnum(taxType != null ? taxType.name() : "OTHER"));
            row.put("amount", formatMoney(amount));
            rows.add(row);
        }

        return shell("REVENUE_BY_TAX_TYPE", "Revenue by Tax Type",
                "Tax collection totals grouped by tax type for the selected period.",
                start, end, preparedBy,
                columns(col("sn", "SN"), col("taxType", "Tax Type"), col("amount", "Amount")),
                rows,
                List.of(
                        summary("Tax Types", String.valueOf(rows.size())),
                        summary("Grand Total", formatMoney(grandTotal))
                )
        );
    }

    private Map<String, Object> buildPaymentStatus(LocalDate start, LocalDate end, User preparedBy) {
        Map<String, Long> counts = taxCollectionRepository.findByCollectionDateBetween(start, end).stream()
                .collect(Collectors.groupingBy(
                        c -> c.getStatus() != null ? c.getStatus().name() : "UNKNOWN",
                        Collectors.counting()
                ));

        List<Map<String, Object>> rows = new ArrayList<>();
        int sn = 1;
        for (Map.Entry<String, Long> entry : counts.entrySet()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sn", sn++);
            row.put("status", entry.getKey());
            row.put("count", entry.getValue());
            rows.add(row);
        }

        return shell("PAYMENT_STATUS", "Payment Status Report",
                "Distribution of tax collections by payment status in the selected period.",
                start, end, preparedBy,
                columns(col("sn", "SN"), col("status", "Status"), col("count", "Count")),
                rows,
                List.of(summary("Status Groups", String.valueOf(rows.size())))
        );
    }

    private Map<String, Object> metricRow(int sn, String metric, String value) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("sn", sn);
        row.put("metric", metric);
        row.put("value", value);
        return row;
    }

    private Map<String, Object> shell(
            String reportType,
            String title,
            String subtitle,
            LocalDate start,
            LocalDate end,
            User preparedBy,
            List<ReportColumnDto> columns,
            List<Map<String, Object>> rows,
            List<Map<String, String>> summaryItems
    ) {
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("reportType", reportType);
        report.put("title", title);
        report.put("subtitle", subtitle);
        report.put("organization", "Rwanda Revenue Authority");
        report.put("platform", "RRA Tax Intelligence Platform");
        report.put("organizationTagline", "TAXES FOR GROWTH AND DEVELOPMENT");
        LocalDateTime now = LocalDateTime.now();
        report.put("referenceNumber", String.format(
                "%03d/RRA/TIP/%d",
                Math.max(rows.size(), 1),
                now.getYear()
        ));
        report.put("documentDate", now.format(DateTimeFormatter.ofPattern("dd-MMM-yyyy", Locale.ENGLISH)));
        report.put("startDate", start.toString());
        report.put("endDate", end.toString());
        report.put("periodLabel", "Period: " + formatDate(start) + " to " + formatDate(end));
        report.put("generatedAt", now.toString());
        report.put("generatedAtDisplay", now.format(DateTimeFormatter.ofPattern("dd/MM/yyyy, HH:mm:ss", Locale.ENGLISH)));
        report.put("preparedBy", preparedBy != null ? preparedBy.getName() : "System");
        report.put("preparedByEmail", preparedBy != null ? preparedBy.getEmail() : "");
        report.put("preparedByRole", preparedBy != null && preparedBy.getRole() != null ? preparedBy.getRole().name() : "");
        report.put("columns", columns.stream().map(c -> {
            Map<String, String> colMap = new LinkedHashMap<>();
            colMap.put("key", c.getKey());
            colMap.put("label", c.getLabel());
            return colMap;
        }).toList());
        report.put("rows", rows);
        report.put("summary", summaryItems);
        report.put("recordCount", rows.size());
        return report;
    }

    private List<ReportColumnDto> columns(ReportColumnDto... items) {
        return List.of(items);
    }

    private ReportColumnDto col(String key, String label) {
        return ReportColumnDto.builder().key(key).label(label).build();
    }

    private Map<String, String> summary(String label, String value) {
        Map<String, String> item = new LinkedHashMap<>();
        item.put("label", label);
        item.put("value", value);
        return item;
    }

    private String formatDate(LocalDate date) {
        return date == null ? "-" : DISPLAY_DATE.format(date);
    }

    private String formatMoney(BigDecimal value) {
        if (value == null) {
            return "RWF 0";
        }
        return "RWF " + String.format(Locale.ENGLISH, "%,.2f", value);
    }

    private String formatEnum(String value) {
        if (value == null) {
            return "-";
        }
        return value.replace('_', ' ');
    }

    private String joinList(Object value) {
        if (value instanceof List<?> list) {
            return list.stream().map(String::valueOf).collect(Collectors.joining(", "));
        }
        return value == null ? "" : String.valueOf(value);
    }
}
