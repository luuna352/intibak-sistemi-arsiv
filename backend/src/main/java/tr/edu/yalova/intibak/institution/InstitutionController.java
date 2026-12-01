package tr.edu.yalova.intibak.institution;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Üniversite / fakülte / bölüm listesi (1.6), sadece okuma: liste YÖK Atlas'tan gelir, ekrandan değiştirilmez. Giriş
 * gerektirir (SecurityConfig: /api/** authenticated).
 */
@RestController
@RequestMapping("/api/universities")
public class InstitutionController {

    private final InstitutionService service;

    public InstitutionController(InstitutionService service) {
        this.service = service;
    }

    @GetMapping
    public List<InstitutionService.UniversityView> universities() {
        return service.listUniversities();
    }

    @GetMapping("/{id}/faculties")
    public List<InstitutionService.FacultyView> faculties(@PathVariable long id) {
        return service.listFaculties(id);
    }
}
