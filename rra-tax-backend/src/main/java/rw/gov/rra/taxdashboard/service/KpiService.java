package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rw.gov.rra.taxdashboard.dto.KpiCreateDto;
import rw.gov.rra.taxdashboard.dto.KpiDto;
import rw.gov.rra.taxdashboard.dto.KpiUpdateDto;
import rw.gov.rra.taxdashboard.entity.KpiDefinition;
import rw.gov.rra.taxdashboard.repository.KpiDefinitionRepository;

import java.util.List;

@Service
public class KpiService {

    @Autowired
    private KpiDefinitionRepository kpiDefinitionRepository;

    @Transactional
    public void ensureSampleKpis() {
        List<KpiDefinition> defaults = List.of(
                seed("Tax Compliance Rate", "Compliance", "95%", "92.4%", "90%", KpiDefinition.Trend.DOWN,
                        "Current month compliance from filing and payment follow-up."),
                seed("Revenue Collection", "Revenue", "RWF 50M", "RWF 51.2M", "RWF 45M", KpiDefinition.Trend.UP,
                        "Year-to-date collections are above target."),
                seed("Audit Closure Time", "Operational", "15 Days", "18 Days", "20 Days", KpiDefinition.Trend.STABLE,
                        "Average audit closure time across all active cases."),
                seed("Digital Adoption", "Strategic", "80%", "78%", "70%", KpiDefinition.Trend.UP,
                        "Digital service uptake across taxpayer channels."),
                seed("E-Filing Adoption", "Digital Service", "85%", "81%", "75%", KpiDefinition.Trend.UP,
                        "Taxpayers using the online filing workflow."),
                seed("Late Declaration Reduction", "Compliance", "10%", "12.5%", "15%", KpiDefinition.Trend.DOWN,
                        "Share of declarations filed after the legal deadline.")
        );

        for (KpiDefinition definition : defaults) {
            if (kpiDefinitionRepository.findByNameIgnoreCase(definition.getName()).isEmpty()) {
                kpiDefinitionRepository.save(definition);
            }
        }
    }

    public List<KpiDto> getAll() {
        if (kpiDefinitionRepository.count() < 5) {
            ensureSampleKpis();
        }
        return kpiDefinitionRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public KpiDto create(KpiCreateDto createDto) {
        if (kpiDefinitionRepository.findByNameIgnoreCase(createDto.getName()).isPresent()) {
            throw new RuntimeException("A KPI with this name already exists");
        }

        KpiDefinition definition = new KpiDefinition();
        definition.setName(createDto.getName());
        definition.setCategory(createDto.getCategory());
        definition.setTargetValue(createDto.getTargetValue());
        definition.setCurrentValue(createDto.getCurrentValue());
        definition.setThresholdValue(createDto.getThresholdValue());
        definition.setTrend(createDto.getTrend() != null ? createDto.getTrend() : KpiDefinition.Trend.STABLE);
        definition.setDescription(createDto.getDescription());
        definition.setActive(createDto.getActive() == null || createDto.getActive());

        return toDto(kpiDefinitionRepository.save(definition));
    }

    @Transactional
    public KpiDto update(Long id, KpiUpdateDto updateDto) {
        KpiDefinition definition = kpiDefinitionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("KPI not found"));

        if (updateDto.getName() != null && !updateDto.getName().isBlank()) {
            kpiDefinitionRepository.findByNameIgnoreCase(updateDto.getName())
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new RuntimeException("A KPI with this name already exists");
                    });
            definition.setName(updateDto.getName());
        }
        if (updateDto.getCategory() != null) definition.setCategory(updateDto.getCategory());
        if (updateDto.getTargetValue() != null) definition.setTargetValue(updateDto.getTargetValue());
        if (updateDto.getCurrentValue() != null) definition.setCurrentValue(updateDto.getCurrentValue());
        if (updateDto.getThresholdValue() != null) definition.setThresholdValue(updateDto.getThresholdValue());
        if (updateDto.getTrend() != null) definition.setTrend(updateDto.getTrend());
        if (updateDto.getDescription() != null) definition.setDescription(updateDto.getDescription());
        if (updateDto.getActive() != null) definition.setActive(updateDto.getActive());

        return toDto(kpiDefinitionRepository.save(definition));
    }

    @Transactional
    public void delete(Long id) {
        KpiDefinition definition = kpiDefinitionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("KPI not found"));
        kpiDefinitionRepository.delete(definition);
    }

    private KpiDefinition seed(String name, String category, String targetValue, String currentValue,
                               String thresholdValue, KpiDefinition.Trend trend, String description) {
        KpiDefinition definition = new KpiDefinition();
        definition.setName(name);
        definition.setCategory(category);
        definition.setTargetValue(targetValue);
        definition.setCurrentValue(currentValue);
        definition.setThresholdValue(thresholdValue);
        definition.setTrend(trend);
        definition.setDescription(description);
        definition.setActive(true);
        return definition;
    }

    private KpiDto toDto(KpiDefinition definition) {
        return KpiDto.builder()
                .id(definition.getId())
                .name(definition.getName())
                .category(definition.getCategory())
                .targetValue(definition.getTargetValue())
                .currentValue(definition.getCurrentValue())
                .thresholdValue(definition.getThresholdValue())
                .trend(definition.getTrend())
                .description(definition.getDescription())
                .active(definition.getActive())
                .status(resolveStatus(definition))
                .createdAt(definition.getCreatedAt())
                .updatedAt(definition.getUpdatedAt())
                .build();
    }

    private String resolveStatus(KpiDefinition definition) {
        if (Boolean.FALSE.equals(definition.getActive())) {
            return "Inactive";
        }
        return switch (definition.getTrend()) {
            case UP -> "On Track";
            case DOWN -> "At Risk";
            case STABLE -> "Stable";
        };
    }
}
