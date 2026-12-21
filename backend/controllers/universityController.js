import mongoose from 'mongoose';
import University from '../models/University.js';
import Country from '../models/Country.js';
import devStore from '../utils/devStore.js';

const normalizeCountryQuery = (raw) => {
  const c = String(raw || '').trim().toLowerCase();
  if (['usa', 'us', 'u.s.', 'u.s.a.', 'united states', 'united states of america'].includes(c)) return ['united states', 'usa', 'us'];
  if (['uk', 'u.k.', 'england', 'scotland', 'wales', 'united kingdom', 'great britain'].includes(c)) return ['united kingdom', 'uk'];
  return [c];
};

// @desc    Get all active study destination countries
// @route   GET /api/universities/countries
// @access  Public
export const getPublicCountries = async (req, res, next) => {
  try {
    let countries = [];
    if (mongoose.connection.readyState === 1) {
      countries = await Country.find({ status: 'active' }).sort({ name: 1 });
    } else {
      countries = await devStore.findCountries({ status: 'active' });
    }
    return res.status(200).json({
      success: true,
      count: countries.length,
      data: { countries },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all universities with search & filtering
// @route   GET /api/universities
// @access  Public
export const getUniversities = async (req, res, next) => {
  try {
    const { search, country, degree, discipline, featured } = req.query;
    let universities = [];

    if (mongoose.connection.readyState === 1) {
      const query = {};
      if (country && country !== 'all') {
        const aliases = normalizeCountryQuery(country);
        query.country = { $in: aliases };
      }
      if (featured === 'true') {
        query.featured = true;
      }
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } },
          { country: { $regex: search, $options: 'i' } },
          { 'programs.name': { $regex: search, $options: 'i' } },
          { 'programs.subject': { $regex: search, $options: 'i' } },
        ];
      }
      universities = await University.find(query).sort({ rank: 1, createdAt: -1 });
    } else {
      const db = devStore.read();
      universities = db.universities || [];
      if (country && country !== 'all') {
        const aliases = normalizeCountryQuery(country);
        universities = universities.filter((u) => aliases.includes((u.country || '').toLowerCase()));
      }
      if (featured === 'true') {
        universities = universities.filter((u) => u.featured);
      }
      if (search) {
        const s = search.toLowerCase();
        universities = universities.filter(
          (u) =>
            (u.name || '').toLowerCase().includes(s) ||
            (u.location || '').toLowerCase().includes(s) ||
            (u.country || '').toLowerCase().includes(s) ||
            (u.programs || []).some((p) => (p.name || '').toLowerCase().includes(s) || (p.subject || '').toLowerCase().includes(s))
        );
      }
    }

    if (degree && degree !== 'all') {
      const d = degree.toLowerCase();
      universities = universities.filter((u) =>
        (u.programs || []).some((p) => {
          const deg = (p.degree || '').toLowerCase();
          if (d === 'undergrad' || d.includes('bachelor')) return deg.includes('b.') || deg.includes('bachelor');
          if (d === 'grad' || d.includes('master') || d.includes('mba')) return deg.includes('m.') || deg.includes('master') || deg.includes('mba');
          if (d.includes('phd')) return deg.includes('ph.d') || deg.includes('phd');
          return deg.includes(d);
        })
      );
    }

    if (discipline && discipline !== 'all') {
      const sub = discipline.toLowerCase();
      universities = universities.filter((u) =>
        (u.programs || []).some(
          (p) =>
            (p.subject || '').toLowerCase().includes(sub) ||
            (p.name || '').toLowerCase().includes(sub) ||
            (p.department || '').toLowerCase().includes(sub)
        )
      );
    }

    return res.status(200).json({
      success: true,
      count: universities.length,
      data: { universities },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single university by slug or id
// @route   GET /api/universities/:slug
// @access  Public
export const getUniversityBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    let university = await University.findOne({ slug: slug.toLowerCase() });

    if (!university && slug.match(/^[0-9a-fA-F]{24}$/)) {
      university = await University.findById(slug);
    }

    if (!university) {
      return res.status(404).json({
        success: false,
        message: `University with identifier '${slug}' not found`,
      });
    }

    return res.status(200).json({
      success: true,
      data: { university },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new university
// @route   POST /api/universities
// @access  Private (Admin)
export const createUniversity = async (req, res, next) => {
  try {
    const university = await University.create(req.body);
    return res.status(201).json({
      success: true,
      message: 'University created successfully',
      data: { university },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update university
// @route   PUT /api/universities/:id
// @access  Private (Admin)
export const updateUniversity = async (req, res, next) => {
  try {
    const university = await University.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!university) {
      return res.status(404).json({
        success: false,
        message: 'University not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'University updated successfully',
      data: { university },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete university
// @route   DELETE /api/universities/:id
// @access  Private (Admin)
export const deleteUniversity = async (req, res, next) => {
  try {
    const university = await University.findByIdAndDelete(req.params.id);
    if (!university) {
      return res.status(404).json({
        success: false,
        message: 'University not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'University deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
