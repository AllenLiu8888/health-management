"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseRepository = void 0;
class BaseRepository {
    constructor(model) {
        this.model = model;
    }
    async findById(id) {
        return this.model.findById(id).lean();
    }
    async findOne(filter) {
        return this.model.findOne(filter).lean();
    }
    async find(filter = {}, options) {
        const { page, limit, sort = '-createdAt' } = options;
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            this.model
                .find(filter)
                .sort(sort)
                .skip(skip)
                .limit(limit)
                .lean(),
            this.model.countDocuments(filter),
        ]);
        const totalPages = Math.ceil(total / limit);
        return {
            data,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1,
            },
        };
    }
    async create(data) {
        const document = new this.model(data);
        const saved = await document.save();
        return saved.toObject();
    }
    async updateById(id, update) {
        return this.model
            .findByIdAndUpdate(id, update, { new: true, runValidators: true })
            .lean();
    }
    async deleteById(id) {
        const result = await this.model.findByIdAndDelete(id);
        return !!result;
    }
}
exports.BaseRepository = BaseRepository;
