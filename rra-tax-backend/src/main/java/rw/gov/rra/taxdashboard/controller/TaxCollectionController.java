package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Optional;
import java.util.Map;

@RestController
@RequestMapping("/api/tax-collections")
public class TaxCollectionController {

    @Autowired
    private TaxCollectionRepository repository;

    @GetMapping
    public ResponseEntity<?> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<TaxCollection> pageResult = repository.findAll(
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "collectionDate")));

        Map<String, Object> response = new HashMap<>();
        response.put("collections", pageResult.getContent());
        response.put("currentPage", pageResult.getNumber());
        response.put("totalItems", pageResult.getTotalElements());
        response.put("totalPages", pageResult.getTotalPages());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TaxCollection>> getById(@PathVariable Long id) {
        return repository.findById(id)
                .map(collection -> ResponseEntity.ok(ApiResponse.<TaxCollection>builder()
                        .success(true)
                        .data(collection)
                        .build()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('MANAGER')")
    @PostMapping
    public ResponseEntity<ApiResponse<TaxCollection>> create(@RequestBody TaxCollection payload) {
        try {
            TaxCollection saved = repository.save(normalizeCollection(new TaxCollection(), payload));
            return ResponseEntity.ok(ApiResponse.<TaxCollection>builder()
                    .success(true)
                    .message("Tax collection recorded successfully")
                    .data(saved)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<TaxCollection>builder()
                    .success(false)
                    .message("Failed to record tax collection: " + e.getMessage())
                    .build());
        }
    }

    @PreAuthorize("hasRole('MANAGER')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TaxCollection>> update(@PathVariable Long id, @RequestBody TaxCollection payload) {
        try {
            Optional<TaxCollection> existing = repository.findById(id);
            if (existing.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            TaxCollection updated = normalizeCollection(existing.get(), payload);
            updated.setId(id);
            TaxCollection saved = repository.save(updated);
            return ResponseEntity.ok(ApiResponse.<TaxCollection>builder()
                    .success(true)
                    .message("Tax collection updated successfully")
                    .data(saved)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<TaxCollection>builder()
                    .success(false)
                    .message("Failed to update tax collection: " + e.getMessage())
                    .build());
        }
    }

    @PreAuthorize("hasRole('MANAGER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        try {
            if (!repository.existsById(id)) {
                return ResponseEntity.notFound().build();
            }
            repository.deleteById(id);
            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("Tax collection deleted successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message("Failed to delete tax collection: " + e.getMessage())
                    .build());
        }
    }

    private TaxCollection normalizeCollection(TaxCollection target, TaxCollection source) {
        target.setTaxType(source.getTaxType() != null ? source.getTaxType() : target.getTaxType());
        target.setAmount(source.getAmount() != null ? source.getAmount() : target.getAmount());
        target.setCollectionDate(source.getCollectionDate() != null ? source.getCollectionDate() : target.getCollectionDate());
        target.setTaxpayerId(source.getTaxpayerId() != null ? source.getTaxpayerId() : target.getTaxpayerId());
        target.setTaxpayerName(source.getTaxpayerName() != null ? source.getTaxpayerName() : target.getTaxpayerName());
        target.setProvince(source.getProvince() != null ? source.getProvince() : target.getProvince());
        target.setDistrict(source.getDistrict() != null ? source.getDistrict() : target.getDistrict());
        target.setSector(source.getSector() != null ? source.getSector() : target.getSector());
        target.setPaymentMethod(source.getPaymentMethod() != null ? source.getPaymentMethod() : target.getPaymentMethod());
        String incomingReference = source.getTransactionReference();
        if (incomingReference != null && !incomingReference.isBlank()) {
            target.setTransactionReference(incomingReference);
        } else if (target.getTransactionReference() == null || target.getTransactionReference().isBlank()) {
            target.setTransactionReference(generateTransactionReference(target.getTaxType()));
        }
        LocalDate collectionDate = target.getCollectionDate();
        target.setFiscalYear(collectionDate != null ? collectionDate.getYear() : target.getFiscalYear());
        target.setFiscalMonth(collectionDate != null ? collectionDate.getMonthValue() : target.getFiscalMonth());
        target.setFiscalQuarter(collectionDate != null ? ((collectionDate.getMonthValue() - 1) / 3) + 1 : target.getFiscalQuarter());
        target.setStatus(source.getStatus() != null ? source.getStatus() : TaxCollection.CollectionStatus.COMPLETED);
        target.setPublished(source.getPublished() != null ? source.getPublished() : Boolean.FALSE);
        return target;
    }

    private String generateTransactionReference(TaxCollection.TaxType taxType) {
        String prefix = taxType != null ? taxType.name() : "TXN";
        return prefix + "-" + System.nanoTime();
    }
}
