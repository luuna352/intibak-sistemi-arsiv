package tr.edu.yalova.intibak.institution;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Ayarlar > Üniversiteler (1.6). Giriş gerektirir (SecurityConfig: /api/** authenticated). */
@RestController
@RequestMapping("/api")
public class InstitutionController {

    private final InstitutionService service;

    public InstitutionController(InstitutionService service) {
        this.service = service;
    }

    @GetMapping("/universities")
    public List<InstitutionService.UniversityView> universities() {
        return service.listUniversities();
    }

    @PostMapping("/universities")
    @ResponseStatus(HttpStatus.CREATED)
    public InstitutionService.UniversityView createUniversity(@RequestBody InstitutionService.NameInput body) {
        return service.createUniversity(body);
    }

    @PutMapping("/universities/{id}")
    public InstitutionService.UniversityView renameUniversity(@PathVariable long id,
            @RequestBody InstitutionService.NameInput body) {
        return service.renameUniversity(id, body);
    }

    @DeleteMapping("/universities/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteUniversity(@PathVariable long id) {
        service.deleteUniversity(id);
    }

    @GetMapping("/universities/{id}/faculties")
    public List<InstitutionService.FacultyView> faculties(@PathVariable long id) {
        return service.listFaculties(id);
    }

    @PostMapping("/universities/{id}/faculties")
    @ResponseStatus(HttpStatus.CREATED)
    public InstitutionService.FacultyView createFaculty(@PathVariable long id,
            @RequestBody InstitutionService.NameInput body) {
        return service.createFaculty(id, body);
    }

    @PutMapping("/faculties/{id}")
    public InstitutionService.FacultyView renameFaculty(@PathVariable long id,
            @RequestBody InstitutionService.NameInput body) {
        return service.renameFaculty(id, body);
    }

    @DeleteMapping("/faculties/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFaculty(@PathVariable long id) {
        service.deleteFaculty(id);
    }

    @PostMapping("/faculties/{id}/departments")
    @ResponseStatus(HttpStatus.CREATED)
    public InstitutionService.DepartmentView createDepartment(@PathVariable long id,
            @RequestBody InstitutionService.DepartmentInput body) {
        return service.createDepartment(id, body);
    }

    @PutMapping("/departments/{id}")
    public InstitutionService.DepartmentView updateDepartment(@PathVariable long id,
            @RequestBody InstitutionService.DepartmentInput body) {
        return service.updateDepartment(id, body);
    }

    @DeleteMapping("/departments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDepartment(@PathVariable long id) {
        service.deleteDepartment(id);
    }
}
