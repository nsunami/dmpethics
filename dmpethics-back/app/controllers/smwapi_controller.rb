class SmwapiController < ApplicationController
  include SmwapiHelper
  rescue_from StandardError, with: :render_smw_error

  # POST
  def create
    add_study(params[:id], params[:title], params[:country], params[:institutions], params[:description], params[:authors], params[:pid], params[:topics], params[:ethics], params[:status])
    render json: {
        status: 200,
        message: "Success",
    }
  end

  # GET
  def index
    res = getExistingData(params[:id])
    render json: {
        status: 200,
        message: "Success",
        existingdata: res
    }
  end

  # DELETE /1/
  def destroy
    delete_study(params[:id])
    render json: {
      status: 200,
      message: "Success"
      }
  end

  private

  def render_smw_error(exception)
    Rails.logger.error("Semantic MediaWiki error: #{exception.class}: #{exception.message}")
    render json: {
      status: 502,
      message: "Semantic MediaWiki request failed"
    }, status: :bad_gateway
  end

end
